// ECHO ISLES, GUESTS: supabase/echo_guests.sql, guests.js and db.js on a throwaway Postgres (as tests/echo/server.test.mjs; nothing online is touched).
//   POSTGRES_JS=<folder of postgres@3.4.5>/src/index.js node --test tests/echo/guests.test.mjs
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { makeDb } from '../../supabase/functions/echo/db.js';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { makeEcho, sayNo, togetherToday } from '../../supabase/functions/echo/server.js';
import { callerOf, foldName, isGuestKey, playName, LIMITS, gateOf } from '../../supabase/functions/echo/guests.js';

const LIB = '/usr/lib/postgresql', BIN = process.env.POSTGRES_BIN || (existsSync(LIB) ? join(LIB, readdirSync(LIB).sort((a, b) => b - a)[0], 'bin') : '');
const js = process.env.POSTGRES_JS ? pathToFileURL(process.env.POSTGRES_JS).href : 'postgres', postgres = (await import(js).catch(() => null))?.default;
const skip = !postgres ? 'the postgres package is not here (POSTGRES_JS)' : !BIN ? 'no Postgres here' : false;
const file = f => readFileSync(new URL('../../supabase/' + f, import.meta.url), 'utf8'), SQL = file('echo_guests.sql');
const code = c => e => { assert.equal(e.code, c, e.stack); return true; };
const as = (cmd, args) => (process.getuid() ? [cmd, args] : ['unshare', ['--user', '--map-user=1000', '--map-group=1000', cmd, ...args]]);
const mark = async staff => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('sky-tester/' + staff)))].map(b => b.toString(16).padStart(2, '0')).join('');
const S = {}, said = [], SECRET = 'only-the-server-knows'; let dir, server, sql, echo, N = 0;
const once = () => (++N).toString(16).padStart(32, '0'), as_ = token => (action, args = {}) => echo({ token, action, args: { rid: `guest-rid-${N++}`, ...args } });
before(async () => {
  if (skip) return;
  dir = mkdtempSync(join(tmpdir(), 'echo-guests-'));
  const port = await new Promise(ok => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
  execFileSync(...as(join(BIN, 'initdb'), ['-D', join(dir, 'data'), '-U', 'postgres', '-A', 'trust', '--no-sync']), { stdio: 'ignore' });
  server = spawn(...as(join(BIN, 'postgres'), ['-D', join(dir, 'data'), '-p', String(port), '-h', '127.0.0.1', '-k', '', '-F']), { stdio: 'ignore' });
  S.url = `postgres://postgres@127.0.0.1:${port}/postgres`; sql = postgres(S.url, { prepare: false, max: 12, onnotice() {}, debug: (c, q) => said.push(q) }); // every question to the database, as it goes out
  for (let n = 0; ; n++) try { await sql`select 1`; break; } catch (e) { if (n > 80) throw e; await new Promise(r => setTimeout(r, 100)); }
  await sql.unsafe(`
    create role anon; create role authenticated;
    create schema app_private;
    create table public.staff (id uuid primary key default gen_random_uuid(), name text not null, active boolean not null default true, view_only boolean not null default false, token text);
    create function app_private.current_staff(p_token text) returns public.staff language plpgsql stable as $$
    declare v public.staff;
    begin
      select * into v from public.staff where token = p_token and active;
      if not found then raise exception using message = 'Your sign-in has expired. Please sign in again.', errcode = '28000'; end if;
      return v;
    end $$;`);
  await sql.unsafe(file('echo.sql')); await sql.unsafe(file('echo2.sql'));
  for (const [k, name] of Object.entries({ own: 'Olaf Janssens', bo: 'Borgward Wit' })) S[k] = (await sql`insert into public.staff (name, token) values (${name}, ${k}) returning id`)[0].id;
  echo = makeEcho({ sql, secret: SECRET, owners: [await mark(S.own)] });
  S.before = await as_('bo')('start', { species: 'vonkel' }); // a colleague plays before the tables of guests are there
  await sql.unsafe(SQL); await sql.unsafe(SQL); // twice does no harm
});
after(async () => {
  await sql?.end({ timeout: 2 });
  if (server) { const gone = new Promise(r => server.once('exit', r)); server.kill('SIGINT'); await gone; }
  if (dir) rmSync(dir, { recursive: true, force: true });
});
const T = (name, fn) => test(name, { skip }, fn), own = (a, g) => as_('own')(a, g);
const word = () => 'G' + [...String(++N)].map(c => 'abcdefghkm'[c]).join(''), come = (code, name = word(), o = once(), from = '') => echo({ action: 'join', args: { code, name, once: o } }, from);
const invite = async (people = 5) => (await own('invite', { people })).made;

test('a play name: letters of any language, one word, cleaned', () => {
  for (const [a, b] of [['Mila', 'Mila'], ['  Mi la ', 'Mila'], ['小云', '小云'], ['Zoë-2', 'Zoë2'], ['<b>x</b>', 'bxb'], ['A', null], ['', null], ['12', null], ['1a', null], [null, null], [7, null], ['abcdefghijklmn', 'abcdefghijklmn'], ['abcdefghijklmno', null], ['\u202eMila\u0000', 'Mila'], ['a\u0301\u0302\u0303\u0304\u0305b', 'a\u0301\u0302\u0303b'.normalize('NFC')]]) assert.equal(playName(a), b, String(a));
});

test('a play name is never cut above a head', async () => { const { cleanName } = await import('../../web/sky/echo/together.js'); for (const n of ['abcdefghijklmn', '小云小云小云小云小云小云小云', 'Zoë2']) assert.equal(cleanName(playName(n)), playName(n)); });

test('the address for the limit: only what the platform sets, never what a client can write', () => {
  const of = o => callerOf(new Headers(o)); assert.equal(of({ 'cf-connecting-ip': '203.0.113.7', 'x-forwarded-for': '1.1.1.1, 203.0.113.7' }), '203.0.113.7');
  for (const o of [{}, { 'x-forwarded-for': '1.1.1.1' }, { 'x-real-ip': '1.1.1.1' }, { 'x-forwarded-for': '1.1.1.1, 2.2.2.2', forwarded: 'for=1.1.1.1' }, { 'cf-connecting-ip': 'x' }, { 'cf-connecting-ip': '1.1.1.1, 2.2.2.2' }, { 'cf-connecting-ip': '1:2:3' }]) assert.equal(of(o), '', JSON.stringify(o));
  const home = '2001:db8:0:12::/64'; for (const v of ['2001:db8:0:12::1', '2001:0DB8:0:12:ffff:1:2:3', '2001:db8:0:12::']) assert.equal(of({ 'cf-connecting-ip': v }), home, v); assert.notEqual(of({ 'cf-connecting-ip': '2001:db8:0:13::1' }), home);
});

T('echo_guests.sql only adds, in a schema of its own, and nobody but the function can reach it', async () => {
  assert.ok(S.before.creatures.length, 'colleagues play without these tables');
  const words = SQL.replace(/--.*$/gm, '').toLowerCase().replace(/on delete cascade/g, '');
  assert.doesNotMatch(words, /\bdrop\b|\btruncate\b|\bdelete\b|\bupdate\b|\bgrant\b|\binsert\b|\bstaff \(|public\./);
  for (const m of words.matchAll(/(?:alter table|create table if not exists) (\S+)/g)) assert.match(m[1], /^echo_guest\./);
  for (const m of words.matchAll(/^create .*$/gm)) assert.match(m[0], /if not exists/);
  const t = await sql`select relname as n, relrowsecurity as rls from pg_class where relnamespace = 'echo_guest'::regnamespace and relkind = 'r' order by 1`;
  assert.deepEqual(t.map(r => r.n), ['echo_boards', 'echo_creatures', 'echo_duels', 'echo_fights', 'echo_players', 'guests', 'invites', 'tries']); assert.ok(t.every(r => r.rls));
  assert.equal((await sql`select count(*)::int as n from pg_policies where schemaname = 'echo_guest'`)[0].n, 0);
  assert.equal((await sql`select count(*)::int as n from pg_constraint where connamespace = 'echo_guest'::regnamespace and confrelid = 'public.staff'::regclass`)[0].n, 0, 'no table points at staff');
  for (const role of ['anon', 'authenticated']) {
    assert.equal((await sql`select has_schema_privilege(${role}, 'echo_guest', 'usage') as may`)[0].may, false);
    for (const r of t) for (const what of ['select', 'insert', 'update', 'delete', 'truncate']) assert.equal((await sql`select has_table_privilege(${role}, ${'echo_guest.' + r.n}, ${what}) as may`)[0].may, false);
    await assert.rejects(sql.begin(async q => { await q.unsafe('set local role ' + role); await q`select * from echo_guest.guests`; }), code('42501'));
  }
  const cols = async s => (await sql`select table_name as t, column_name as c, data_type as d, is_nullable as n, column_default as f from information_schema.columns where table_schema = ${s} and table_name in ('echo_players', 'echo_creatures', 'echo_duels', 'echo_fights') order by 1, 2`).map(r => ({ ...r }));
  assert.deepEqual(await cols('echo_guest'), await cols('public'), 'the same columns as for colleagues');
  const checks = async s => (await sql`select conrelid::regclass::text as t, pg_get_constraintdef(oid) as d from pg_constraint where connamespace = ${s}::regnamespace and contype in ('c', 'p') and conrelid::regclass::text ~ 'echo_(players|creatures|duels|fights)$' order by 1, 2`).map(r => r.t.replace(/^.*\./, '') + ' ' + r.d);
  assert.deepEqual(await checks('echo_guest'), await checks('public'));
});

T('an invitation: only the owner makes one, only hashes are kept, and the guest plays', async () => {
  for (const a of ['invite', 'invites', 'inviteOff', 'guestOff']) { await assert.rejects(as_('bo')(a, { id: S.own }), code('bad')); await assert.rejects(echo({ token: 'wrong', action: a }), code('28000')); }
  assert.deepEqual((await own('invites')).links, []);
  const one = await own('invite'); assert.equal(one.links[0].max, 1, 'for one person, unless the owner says more'); await own('inviteOff', { id: one.made.id }); for (const people of [0, 6, 1.5, '3', null]) if (people !== null) await assert.rejects(own('invite', { people }), code('bad'));
  const a = await own('invite', { people: 5 }); assert.match(a.made.code, /^[A-Za-z0-9_-]{22}$/); assert.equal(a.links[0].id, a.made.id); assert.equal(a.links[0].max, 5); assert.ok(Math.abs(a.links[0].until - a.links[0].at - 14 * 864e5) < 2000);
  const g = await come(a.made.code, ' Mi la '); assert.match(g.key, /^echoguest_[0-9a-f]{64}$/); assert.equal(g.name, 'Mila'); S.mila = g; S.code = a.made.code;
  const all = JSON.stringify([await sql`select * from echo_guest.invites`, await sql`select * from echo_guest.guests`, await sql`select * from echo_guest.tries`]); assert.ok(!all.includes(a.made.code) && !all.includes(g.key) && !all.includes(g.key.slice(10)));
  assert.equal((await as_(g.key)('start', { species: 'porsela' })).creatures.length, 1); assert.equal((await as_(g.key)('hello')).creatures[0].species, 'porsela');
  const l = (await own('invites')).links[0]; assert.equal(l.used, 1); assert.deepEqual(l.guests.map(q => [q.id, q.name]), [[g.id, 'Mila']]); assert.ok(!('code' in l));
  for (const x of ['invite', 'invites', 'inviteOff', 'guestOff']) await assert.rejects(as_(g.key)(x, { id: g.id }), code('bad')); // a guest invites nobody
});

T('a guest key is no sign-in of a colleague, and the other way round', async () => {
  const q = async f => { said.length = 0; await f(); return said.join('\n'); };
  await sql`insert into public.staff (name, token) values ('Trap', ${S.mila.key})`; // even if a colleague had exactly this token
  const a = await q(() => as_(S.mila.key)('hello')); assert.doesNotMatch(a, /current_staff|public/); assert.match(a, /echo_guest/); await sql`delete from public.staff where name = 'Trap'`;
  await assert.rejects(sql`select * from app_private.current_staff(${S.mila.key})`, code('28000'));
  const b = await q(() => as_('bo')('hello')); assert.doesNotMatch(b, /echo_guest/); assert.match(b, /current_staff/);
  for (const k of [S.mila.key + '0', S.mila.key.slice(0, -1), 'echoguest_', 'echoguest_' + 'bo', S.mila.key.toUpperCase().replace('ECHOGUEST', 'echoguest'), 'echoguest_' + 'a'.repeat(64)]) { assert.ok(isGuestKey(k)); const t = await q(() => assert.rejects(as_(k)('hello'), code('28000'))); assert.doesNotMatch(t, /current_staff/, k); }
  for (const k of ['ab'.repeat(32), S.mila.key.slice(10), S.mila.id]) { const t = await q(() => assert.rejects(as_(k)('hello'), code('28000'))); assert.doesNotMatch(t, /echo_guest/); }
  assert.deepEqual(sayNo(Object.assign(Error('x'), { code: '28000' })).status, 401);
});

T('no guest ever sees a colleague, no colleague a guest: every question of db.js', async () => {
  const two = await come(S.code, 'Juno'); await as_(two.key)('start', { species: 'vonkel' }); S.juno = two;
  // four players with everything others can see: a team that may be challenged, a house, an open ticket, a won fight, a duel
  const w = { id: 'meadow1.0.5', species: 'mosso', since: 1, until: 2 };
  for (const [home, id] of [['public', S.bo], ['public', S.own], ['echo_guest', S.mila.id], ['echo_guest', two.id]]) {
    const T = t => sql(home + '.echo_' + t); await sql`insert into ${T('players')} (staff_id) values (${id}) on conflict do nothing`;
    const ids = [1, 2, 3].map(() => crypto.randomUUID()); for (const c of ids) await sql`insert into ${T('creatures')} (id, staff_id, species, level, temper) values (${c}, ${id}, 'mosso', 5, 'calm')`;
    await sql`update ${T('players')} set share = true, fight = ${ids}::uuid[], updated_at = now(), data = coalesce(data, '{}'::jsonb) || ${sql.json({ house: { mine: id }, near: [{ id: 'open-' + id, animals: [{ ...w, who: id }] }], felled: [{ id: 'won-' + id, from: 1, to: 2, ids: [] }] })} where staff_id = ${id}`;
    await sql`insert into ${T('fights')} (id, staff_id, kind, vs, seed, data, at, result) values (${id}, ${id}, 'wild', 'x', 1, '{}', now(), '{}')`;
    for (const v of [S.bo, S.own, S.mila.id, two.id]) await sql`insert into ${T('duels')} (id, staff_id, kind, vs, seed, a, b, at, won, done_at) values (gen_random_uuid(), ${id}, 'rival', ${'r:' + v}, 1, '{}', '{}', now(), true, now())`;
  }
  const people = [S.bo, S.own, S.mila.id, two.id], tickets = people.flatMap(i => ['open-' + i, 'won-' + i, i]);
  for (const [guests, me, mate, strangers] of [[false, S.bo, S.own, [S.mila.id, two.id]], [true, S.mila.id, two.id, [S.bo, S.own]]]) {
    const seen = await makeDb(sql, { guests }).tx(me, async t => ({ rivals: await t.rivals(me, 50), one: await Promise.all(people.map(i => t.rival(i))), houses: await t.houses(me, 50), inside: await Promise.all(people.map(i => t.house(i))), running: await t.running([w.id]), won: await t.won(tickets), visits: await t.visits(me, 0), fight: await Promise.all(strangers.map(i => t.fight(i))), list: await t.creatures() }));
    assert.deepEqual(seen.rivals.map(r => r.id), [mate]); assert.equal(seen.one.filter(Boolean).length, 2); assert.deepEqual(seen.houses.map(r => r.id), [mate]); assert.equal(seen.inside.filter(Boolean).length, 2);
    assert.deepEqual(seen.running.map(r => r.who), [mate]); assert.deepEqual(seen.won.map(r => r.id).sort(), ['open-' + mate, 'won-' + mate, mate].sort()); assert.equal(seen.visits, 2); assert.deepEqual(seen.fight, [null, null]);
    const text = JSON.stringify(seen); for (const i of strangers) assert.ok(!text.includes(i)); for (const n of guests ? ['Olaf', 'Borgward'] : ['Mila', 'Juno']) assert.ok(!text.includes(n), n);
  }
  // somebody else's animals cannot be written either
  const his = (await sql`select id from public.echo_creatures where staff_id = ${S.bo}`)[0].id; await makeDb(sql, { guests: true }).tx(S.mila.id, async t => { await t.removeCreature(his); await t.saveCreature({ id: his, species: 'vonkel', stage: 0, level: 99, xp: 0, temper: 'calm', hue: 'plain', at: 1 }); });
  const [r] = await sql`select level, left_at from public.echo_creatures where id = ${his}`; assert.ok(r.level < 99 && r.left_at == null);
  // and through the front door: every action the rules know, asked by a guest with the ids of colleagues
  const acts = [...new Set([...readFileSync(new URL('../../web/sky/echo/rules/core.js', import.meta.url), 'utf8').matchAll(/^\s{4}(?:async )?([a-zA-Z]+)\(x/gm)].map(m => m[1]))]; assert.ok(acts.length > 15, acts.join());
  await sql`update echo_guest.echo_players set data = null`; await as_(two.key)('hello').catch(() => {}); said.length = 0;
  for (const a of [...acts, 'houses', 'house', 'rivals', 'together']) for (const args of [{}, { id: S.bo, vs: 'r:' + S.bo, who: S.bo, house: S.bo }]) { const o = await as_(two.key)(a, args).then(JSON.stringify, e => e.code + e.message); assert.ok(!o.includes('Olaf') && !o.includes('Borgward') && !o.includes(S.own), a + o); }
  assert.doesNotMatch(said.join('\n'), /public|current_staff/);
});

T('a link that is full, old, taken back or never was: one and the same answer; six at once are five', async () => {
  const say = async f => { try { await f(); } catch (e) { return JSON.stringify(sayNo(e)); } assert.fail('came in'); }, answers = new Set();
  const a = await invite(), six = await Promise.allSettled(Array.from({ length: 6 }, (_, i) => come(a.code, 'Gast' + 'abcdef'[i]))); assert.equal(six.filter(r => r.status === 'fulfilled').length, 5); answers.add(JSON.stringify(sayNo(six.find(r => r.reason).reason)));
  assert.equal(new Set(six.filter(r => r.value).map(r => r.value.key)).size, 5); assert.equal((await own('invites')).links.find(l => l.id === a.id).used, 5); S.five = six.filter(r => r.value).map(r => r.value);
  const b = await invite(); await sql`update echo_guest.invites set expires_at = now() - interval '1 second' where id = ${b.id}`; answers.add(await say(() => come(b.code)));
  const c = await invite(); await own('inviteOff', { id: c.id }); answers.add(await say(() => come(c.code)));
  for (const k of ['A'.repeat(22), '', null, 7, {}, "'; --", 'x'.repeat(9999)]) answers.add(await say(() => come(k)));
  answers.add(await say(() => come(a.code, 'Nieuw', 'short')));
  assert.deepEqual([...answers], [JSON.stringify({ status: 400, body: { code: 'no_invite', message: 'no_invite' } })]);
  for (const k of [a.code, 'A'.repeat(22)]) await assert.rejects(come(k, '!'), code('bad_name')); // the name is looked at before the link: that says nothing about it either
});

T('the answer got lost: the same phone asks again and is the same guest, also when the link is full by now', async () => {
  const a = await invite(), o = once(), [x, y] = await Promise.all([come(a.code, 'Noor', o), come(a.code, 'Noor', o)]); assert.deepEqual(x, y); assert.equal((await own('invites')).links.find(l => l.id === a.id).used, 1);
  for (let i = 0; i < 4; i++) await come(a.code); assert.equal((await come(a.code, 'Noor', o)).key, x.key); await assert.rejects(come(a.code, 'Laat'), code('no_invite'));
});

T('only this one: a guest who is removed is out at once, with the link that brought him in; the others stay', async () => {
  const a = await invite(), o = once(), x = await come(a.code, 'Weg', o), y = await come(a.code, 'Blijf'); await as_(x.key)('start', { species: 'vonkel' });
  const r0 = await as_(y.key)('together'); const l = await own('guestOff', { id: x.id, only: true }); assert.ok(!JSON.stringify(l).includes(x.id));
  for (const act of ['hello', 'together', 'speed', 'rivals']) await assert.rejects(as_(x.key)(act), code('28000'));
  await assert.rejects(come(a.code, 'Weer', o), code('no_invite')); await assert.rejects(come(a.code, 'Weer'), code('no_invite')); assert.ok(await as_(y.key)('hello'));
  const r1 = await as_(y.key)('together'); assert.notEqual(r1.room, r0.room, 'who was removed knows only the old room'); assert.ok(r0.until - r0.now <= 3e5); assert.equal(r1.who, r0.who);
  assert.equal((await sql`select count(*)::int as n from echo_guest.echo_creatures where staff_id = ${x.id}`)[0].n, 1, 'nothing is thrown away');
  for (const id of [undefined, 'x', 5, "'"]) await assert.rejects(own('guestOff', { id }), code('bad')); await own('guestOff', { id: S.bo }); assert.ok(await as_('bo')('hello')); // the number of a colleague does nothing
});

T('two rooms: guests and colleagues never the same, the owner goes to either, and never with the real name', async () => {
  const g = await as_(S.mila.key)('together'), h = await as_(S.juno.key)('together'), c = await as_('bo')('together'), o = await own('together'), v = await own('together', { with: 'guests', name: 'Nevel' });
  assert.match(g.room, /^sky-[0-9a-f]{32}$/); assert.equal(g.room, h.room); assert.equal(v.room, g.room); assert.equal(o.room, c.room); assert.notEqual(g.room, c.room); assert.equal(g.name, 'Mila'); assert.equal(v.name, 'Nevel'); assert.equal(o.name, 'Olaf');
  assert.equal(new Set([g.who, h.who, c.who, o.who, v.who]).size, 5, 'nobody can see that two marks are one person'); for (const q of [g, h, v]) assert.match(q.who, /^[0-9a-f]{12}$/);
  for (const name of [undefined, '', '!', 'x'.repeat(40)]) assert.equal((await own('together', { with: 'guests', name })).name, 'Host');
  await assert.rejects(as_('bo')('together', { with: 'guests' }), code('bad')); assert.equal((await as_(S.mila.key)('together', { with: 'colleagues' })).room, g.room);
  const was = await togetherToday({ secret: SECRET, name: 'Borgward Wit', now: c.now, staff: S.bo }); assert.deepEqual({ ...c, now: 0 }, { ...was, now: 0 }, 'the room of colleagues is what it always was');
});

T('at most fifty guests, a few links, and not endless tries', async () => {
  const a = await invite(), n = (await sql`select count(*)::int as n from echo_guest.guests where active`)[0].n; await sql`insert into echo_guest.guests (name, key_hash, invite) select 'Vul', md5(i::text) || md5(i::text), ${a.id} from generate_series(1, ${LIMITS.guests - n - 1}) i`;
  const two = await Promise.allSettled([come(a.code, 'Een'), come(a.code, 'Twee')]); assert.deepEqual(two.map(r => r.status).sort(), ['fulfilled', 'rejected']); assert.equal(two.find(r => r.reason).reason.code, 'no_invite');
  await sql`delete from echo_guest.guests where name = 'Vul'`; for (let i = 0; i < 40; i++) if (await own('invite').then(() => false, e => e.code === 'many')) break; await assert.rejects(own('invite'), code('many'));
  await sql`truncate echo_guest.tries`; for (let i = 0; i < LIMITS.mine; i++) await assert.rejects(come('A'.repeat(22), word(), once(), '10.1.2.3'), code('no_invite')); await assert.rejects(come(a.code, word(), once(), '10.1.2.3'), code('slow')); assert.ok(await come(a.code, 'Ander', once(), '10.1.2.4'));
  const rows = await sql`select who from echo_guest.tries`; assert.ok(rows.every(r => !r.who.includes('10.1')) && rows.length === 3); await sql`update echo_guest.tries set n = ${LIMITS.all} where who = 'all'`; await assert.rejects(come('A'.repeat(22), word(), once(), '10.1.2.5'), code('slow')); assert.ok(await come(a.code, word(), once(), '10.1.2.5'), 'who has a good link does not wait for who tries wrong ones');
  await sql`truncate echo_guest.tries`; for (const bad of [[7], ['x'], ['A'.repeat(22), '!'], ['A'.repeat(22), 'Host'], ['A'.repeat(22), 'Mila', 'x']]) await assert.rejects(come(bad[0], bad[1], bad[2], '10.1.2.6')); assert.equal((await sql`select count(*)::int as n from echo_guest.tries`)[0].n, 0, 'what can never be right is not even written down');
});

T('nothing of a key or a link ever goes in a log', async () => {
  const log = [], was = [console.log, console.error]; console.log = console.error = (...x) => log.push(x.join(' ')); try {
    await as_(S.mila.key)('trouble', { why: 'lost' }); await as_(S.mila.key)('speed', { fps: 30 }); for (const f of [() => as_(S.mila.key)('nope'), () => come(S.code, 'Mila', 'x'), () => as_('echoguest_x')('hello')]) try { await f(); } catch (e) { sayNo(e); }
  } finally { [console.log, console.error] = was; } assert.equal(log.length, 2); assert.ok(!/echoguest|[0-9a-f]{20}/.test(log.join()) && !log.join().includes(S.code));
});

test('no question of db.js names a table itself: it comes from T, so that guests and colleagues each get their own; also what is joined to it later', () => {
  const s = file('functions/echo/db.js').replace(/^\s*\/\/.*$/gm, ''), i = s.indexOf('export async function acrossTickets'), j = s.indexOf('\nexport function makeDb'); assert.ok(i > 0 && j > i);
  assert.doesNotMatch(s.slice(0, i) + s.slice(j), /(public|echo_guest)\.echo_/, 'write ${T.players}, ${T.boards}, ... and mind a function whose own argument is called T');
});

// THE OWNER AND A GUEST side by side: the one thing that is looked up in the other set of tables
T('tickets across: the owner and his guests only, by the whole id, only the fight, and it only reads', async () => {
  const { acrossTickets } = await import('../../supabase/functions/echo/db.js'), set = async (home, id, mark) => { await sql`insert into ${sql(home + '.echo_players')} (staff_id) values (${id}) on conflict do nothing`; await sql`update ${sql(home + '.echo_players')} set updated_at = now(), data = coalesce(data, '{}'::jsonb) || ${sql.json({ near: [{ id: 'open-' + mark, animals: [{ id: 'x', who: id }] }], felled: [{ id: 'won-' + mark, from: 1, to: 2, ids: ['x'] }] })} where staff_id = ${id}`; };
  const guest = S.juno?.id, mila = S.mila.id; await sql`update echo_guest.guests set active = true where id = ${mila}`; await set('public', S.own, 'own'); await set('public', S.bo, 'bo'); await set('echo_guest', mila, 'mila');
  const all = ['open-own', 'won-own', 'open-bo', 'won-bo', 'open-mila', 'won-mila'], ids = l => l.map(r => r.id).sort(), ask = (over, l = all) => sql.begin(q => acrossTickets(q, over, l)); said.length = 0;
  assert.deepEqual(ids(await ask({ guests: true })), ['open-mila', 'won-mila']); assert.doesNotMatch(said.join('\n'), /public/); said.length = 0;
  const l = await ask({ owner: S.own }); assert.deepEqual(ids(l), ['open-own', 'won-own'], 'the owner, and no other colleague'); assert.doesNotMatch(said.join('\n'), /echo_guest|\b(insert|update|delete)\b|public\.staff/);
  assert.deepEqual(l.find(r => r.id === 'open-own'), { id: 'open-own', state: 'open' }); assert.deepEqual(l.find(r => r.id === 'won-own'), { id: 'won-own', win: { id: 'won-own', from: 1, to: 2, ids: ['x'] } }); assert.ok(!JSON.stringify(l).includes(S.own) && !JSON.stringify(l).includes('Olaf'));
  for (const bad of [['open-ow'], ['open-%'], ['open-own,open-bo'], ['OPEN-OWN'], [''], []]) assert.deepEqual(await ask({ owner: S.own }, bad), [], String(bad));
  for (const over of [null, undefined, {}, { owner: null }, { owner: 'x' }, { owner: mila }, { owner: guest }]) assert.deepEqual(await ask(over), []);
  await sql`update echo_guest.guests set active = false where id = ${mila}`; assert.deepEqual(await ask({ guests: true }), [], 'who was removed is not looked at either'); await sql`update echo_guest.guests set active = true where id = ${mila}`;
});

T('a fight side by side through the front door: the owner and a guest are both paid, a colleague and a guest never', async () => {
  const { beginOpen } = await import('../../web/sky/combat/profile_record.js'), { HUNT_VERSION } = await import('../../web/sky/combat/profile_version.js'), { heroOf } = await import('../../web/sky/echo/rules/hero.js');
  const { wildsAt } = await import('../../web/sky/echo/rules/wilds.js'), { makeCourse } = await import('../../web/sky/places/isles.js'), { newRunner, floorAt } = await import('../../web/sky/sim.js'), { clear } = await import('../../web/sky/camera.js'), C = makeCourse();
  await sql`update echo_guest.invites set revoked_at = now() where revoked_at is null`; await sql`update echo_guest.guests set active = false where id <> ${S.mila.id}`; await sql`truncate echo_guest.tries`; await sql`update public.echo_players set data = null`; await sql`update echo_guest.echo_players set data = null`;
  // a clock and dice of its own: a wild animal stays a minute and a half, so on the real clock this would be another fight every time
  await sql.unsafe(`create schema fake; create table fake.at (t timestamptz); insert into fake.at values (now()); create function fake.clock_timestamp() returns timestamptz language sql volatile as 'select t from fake.at'`);
  const sql2 = postgres(S.url, { prepare: false, max: 2, onnotice() {}, connection: { search_path: 'fake, pg_catalog, public' }, debug: (c, q) => said.push(q) }); let T0 = 1760000000000, dice = 0;
  const clock = t => sql`update fake.at set t = ${new Date(t)}`, game = makeEcho({ sql: sql2, secret: SECRET, owners: [await mark(S.own)], roll: () => (dice = (dice * 7919 + 104729) % 1000003) / 1000003 * .5 + .2 }), as2 = token => (action, args = {}) => game({ token, action, args: { rid: `guest-rid-${N++}`, ...args } });
  const link = await invite(), P = { own: ['public', S.own, 'own'], bo: ['public', S.bo, 'bo'] }; for (const n of ['Ada', 'Bea']) { const g = await come(link.code, n); P[n] = ['echo_guest', g.id, g.key]; }
  const data = async (k, f) => { const [home, id] = P[k], t = sql(home + '.echo_players'), d = (await sql`select data from ${t} where staff_id = ${id}`)[0]?.data; if (f) { f(d); await sql`update ${t} set data = ${sql.json(d)} where staff_id = ${id}`; } return d; };
  const strike = (d, until) => { const { F } = d; for (let i = 0; i < 9000 && !F.result && !until?.(); i++) { const e = F.primary, yaw = Math.atan2(e.x - F.player.x, e.z - F.player.z), far = Math.hypot(e.x - F.player.x, e.z - F.player.z) > 1.9; d.step({ attack: i % 14 === 0, x: far ? Math.sin(yaw) : 0, z: far ? Math.cos(yaw) : 0, dodge: i % 97 === 50 }); } };
  async function pair(a, b) { // a beats it; b struck it as well, hears it from a, and asks to be paid
    const fights = {}; let at; T0 += 6e5; await clock(T0);
    for (const [k, level] of [[a, 40], [b, 12]]) {
      const go = as2(P[k][2]); await data(k).then(async d => { if (!d) { await go('start', { species: 'porsela' }); await go('hero', { enter: true }); } }); await data(k, d => { d.hero = Object.assign(heroOf({}), { level, wins: 9 }); d.gone = []; d.near = []; d.felled = []; });
      const { now } = await go('hello'); assert.equal(now, T0);
      at ??= wildsAt(now, C.homes).filter(w => !w.herd && !w.demon && w.level >= 3 && w.level <= 20).map(w => { const h = C.homes.find(q => q.id === w.home), z = h.z - 2; return { w, h, me: { x: h.x, z, y: floorAt(C, h.x, z, h.y + .4) } }; }).find(({ h, me }) => h.kind !== 'water' && h.kind !== 'air' && Math.abs(me.y - h.y) < .5 && clear(C, h.x, h.y + 1, h.z, me.x, me.y + 1, me.z) === 1); assert.ok(at);
      const o = await go('hunt', { ready: true, land: 'isles', version: HUNT_VERSION, map: C.seed, ids: [at.w.id] });
      fights[k] = beginOpen({ do: go }, { C, player: Object.assign(newRunner(k), { ...at.me, yaw: 0, vx: 0, vz: 3, ground: true }), ticket: { hunt: o.hunt, setup: o.setup }, animals: [{ id: at.w.id, x: at.h.x, y: at.h.y, z: at.h.z, yaw: 0 }], at: T0, along: true });
    }
    const A = fights[a], B = fights[b], id = at.w.id; strike(B, () => B.struck.has(id)); assert.ok(B.struck.has(id) && !B.F.result); strike(A); assert.equal(A.F.result, 'win');
    await clock(T0 + 120000); B.heard(0, id, A.hunt); B.step({}); assert.equal(B.F.result, 'win'); const won = await A.finish(); assert.ok(won.won, JSON.stringify(won)); const xp = (await data(b)).hero.xp, went = said.length;
    const o = await as2(P[b][2])('huntEnd', { hunt: B.hunt, open: B.open, together: B.claims, tape: B.tape() }); return { o, paid: (await data(b)).hero.xp > xp, asked: said.slice(went).join('\n') };
  }
  try {
  for (const [a, b] of [['Ada', 'own'], ['own', 'Ada'], ['Ada', 'Bea']]) { const { o, paid } = await pair(a, b); assert.ok(o.won && o.together && paid, `${a} ${b} ${JSON.stringify(o).slice(0, 300)}`); for (const q of ['own', 'bo', 'Ada', 'Bea']) assert.ok(!JSON.stringify(o).includes(P[q][1])); }
  for (const [a, b] of [['Ada', 'bo'], ['bo', 'Ada']]) { const { o, paid, asked } = await pair(a, b); assert.deepEqual([o.wait, o.won, paid], [true, undefined, false], `${a} ${b}: as a ticket nobody knows`); if (b === 'bo') assert.doesNotMatch(asked, /echo_guest/, 'a colleague is not even looked up'); }
  await sql`update echo_guest.invites set made_by = ${S.bo} where id = ${link.id}`; // a link that somebody else made, if there ever is one: no fight goes across for that guest, not with the owner and not with who made it
  for (const a of ['own', 'bo']) { const { o, paid } = await pair(a, 'Ada'); assert.deepEqual([o.wait, paid], [true, false], a); }
  await sql`update echo_guest.invites set made_by = ${S.own} where id = ${link.id}`;
  } finally { await sql2.end({ timeout: 2 }); }
});

T('without the secret of the server nobody comes in and no link is made', async () => {
  const bare = makeEcho({ sql, secret: '', owners: [await mark(S.own)] }), n = (await sql`select count(*)::int as n from echo_guest.guests`)[0].n;
  await assert.rejects(bare({ action: 'join', args: { code: 'A'.repeat(22), name: 'Mila', once: once() } }), code('no_invite')); await assert.rejects(bare({ token: 'own', action: 'invite' }), code('many')); assert.equal((await sql`select count(*)::int as n from echo_guest.guests`)[0].n, n);
});

// ------------------------------------------------------------ after the security review of 1-1-2027
T('removing takes everybody who came with that link, and nobody of another one', async () => {
  const a = await invite(3), b = await invite(1), x = await come(a.code), y = await come(a.code), z = await come(b.code), r0 = await as_(z.key)('together');
  const l = await own('guestOff', { id: y.id }); for (const k of [x, y]) { await assert.rejects(as_(k.key)('hello'), code('28000')); assert.ok(!JSON.stringify(l).includes(k.id)); } assert.ok(await as_(z.key)('hello')); await assert.rejects(come(a.code), code('no_invite'));
  assert.notEqual((await as_(z.key)('together')).room, r0.room); await own('guestOff', { id: y.id }); assert.ok(await as_(z.key)('hello'), 'twice does nothing more');
});

T('one counter for each guest: every question, also a refused one, before the game; fights played again much sooner; another guest notices nothing', async () => {
  const a = await invite(2), x = await come(a.code), y = await come(a.code), n = async w => (await sql`select coalesce(sum(n), 0)::int as n from echo_guest.tries where who = ${w + x.id}`)[0].n, set = (w, v) => sql`insert into echo_guest.tries (who, slot, n) values (${w + x.id}, ${Math.floor(Date.now() / 1000 / LIMITS.slot)}, ${v}) on conflict (who, slot) do update set n = ${v}`;
  let k = 0; for (const act of ['me', 'together', 'speed', 'hello', 'nope', 'huntEnd']) { await as_(x.key)(act, { rid: 'the-same-rid-again' }).catch(() => {}); assert.equal(await n('guest/'), ++k, act); } assert.equal(await n('fight/'), 0);
  for (const q of [{ ask: true }, { retreat: true }, {}]) await as_(x.key)('huntEnd', { hunt: 'x', ...q }).catch(() => {}); assert.equal(await n('fight/'), 0, 'asking how it went and leaving play nothing'); await as_(x.key)('huntEnd', { hunt: 'x', tape: 'x' }).catch(() => {}); assert.equal(await n('fight/'), 1);
  await as_(x.key)('huntEnd', { more: true, part: 0, hunt: 'x', tape: 'x' }).catch(() => {}); assert.equal(await n('fight/'), 1, 'a part in the middle is only put away');
  await set('fight/', LIMITS.fights); await assert.rejects(as_(x.key)('huntEnd', { hunt: 'x', tape: 'x' }), code('slow')); await assert.rejects(as_(x.key)('huntEnd', { hunt: 'x', ask: true }), e => e.code !== 'slow'); assert.ok(await as_(x.key)('hello'));
  await set('guest/', LIMITS.calls); said.length = 0; for (const act of ['me', 'together', 'speed', 'trouble', 'hello', 'huntEnd']) await assert.rejects(as_(x.key)(act), code('slow'), act); assert.doesNotMatch(said.join('\n'), /echo_players/, 'the game is not even opened'); assert.ok(await as_(y.key)('hello'));
  assert.ok(LIMITS.calls > 900 + 60, 'above what the rules let through'); await sql`insert into echo_guest.tries (who, slot) values ('old', 1)`; await sql`delete from echo_guest.tries where who = ${'guest/' + x.id}`; await as_(x.key)('me'); assert.equal((await sql`select count(*)::int as n from echo_guest.tries where who = 'old'`)[0].n, 0, 'old counts are cleared');
});

T('guests have connections of their own: while theirs are all taken, a colleague is served', async () => {
  const mine = [], theirs = [], A = postgres(S.url, { prepare: false, max: 2, onnotice() {}, debug: (c, q) => mine.push(q) }), B = postgres(S.url, { prepare: false, max: 1, onnotice() {}, debug: (c, q) => theirs.push(q) }); let free; try {
    const e = makeEcho({ sql: A, guestSql: B, secret: SECRET, owners: [await mark(S.own)] }), a = (await e({ token: 'own', action: 'invite' })).made; assert.equal(theirs.length, 0, 'the owner is a colleague');
    mine.length = 0; const g = await e({ action: 'join', args: { code: a.code, name: word(), once: once() } }); await e({ token: g.key, action: 'hello' }); assert.equal(mine.length, 0); assert.ok(theirs.length > 5);
    const held = B.begin(async () => new Promise(ok => { free = ok; })); while (!free) await new Promise(ok => setTimeout(ok, 5)); let waits = true; const late = e({ token: g.key, action: 'hello' }).then(() => { waits = false; }); assert.ok(await e({ token: 'bo', action: 'hello' })); assert.ok(waits); free(); await held; await late;
  } finally { free?.(); await A.end({ timeout: 2 }); await B.end({ timeout: 2 }); }
});

T('a key that is not used for sixty days opens nothing, and its place is free; one that is used lives on', async () => {
  const a = await invite(2), o = once(), x = await come(a.code, word(), o), y = await come(a.code), old = d => sql`update echo_guest.guests set last_seen = now() - make_interval(days => ${d}) where id = ${x.id}`;
  await old(59); assert.ok(await as_(x.key)('me')); assert.ok((await sql`select now() - last_seen < interval '1 minute' as is from echo_guest.guests where id = ${x.id}`)[0].is, 'used: it begins again');
  await old(61); await assert.rejects(as_(x.key)('me'), code('28000')); await assert.rejects(come(a.code, 'Terug', o), code('no_invite'), 'not through the door again either'); assert.ok(await as_(y.key)('me'));
  const b = await invite(1), n = (await sql`select count(*)::int as n from echo_guest.guests where active and last_seen > now() - interval '60 days'`)[0].n; await sql`insert into echo_guest.guests (name, key_hash, invite) select 'Vul', md5('v' || i) || md5('v' || i), ${a.id} from generate_series(1, ${LIMITS.guests - n - 1}) i`; assert.ok(await come(b.code)); await sql`delete from echo_guest.guests where name = 'Vul'`;
});

T('the switch: no guest comes in or plays, nothing is lost, colleagues notice nothing, and the owner can still remove', async () => {
  let on = false; const e = makeEcho({ sql, secret: SECRET, owners: [await mark(S.own)], open: () => on }), a = await invite(2), g = await come(a.code); said.length = 0;
  for (const act of ['me', 'hello', 'together', 'speed']) await assert.rejects(e({ token: g.key, action: act }), code('closed')); await assert.rejects(e({ action: 'join', args: { code: a.code, name: word(), once: once() } }), code('closed')); assert.equal(said.length, 0, 'the database is not asked');
  assert.deepEqual(sayNo(Object.assign(Error('closed'), { code: 'closed' })), { status: 400, body: { code: 'closed', message: 'closed' } });
  await assert.rejects(e({ token: 'own', action: 'invite' }), code('closed')); await assert.rejects(e({ token: 'own', action: 'together', args: { with: 'guests' } }), code('closed')); assert.equal((await e({ token: 'own', action: 'invites' })).closed, true); assert.ok(await e({ token: 'bo', action: 'hello' })); assert.ok((await e({ token: 'own', action: 'together' })).room);
  on = true; assert.ok(await e({ token: g.key, action: 'hello' })); on = false; assert.ok(!JSON.stringify(await e({ token: 'own', action: 'guestOff', args: { id: g.id } })).includes(g.id)); on = true; await assert.rejects(e({ token: g.key, action: 'hello' }), code('28000'));
});

T('names: nobody is called Host, or as somebody who plays already, also not with letters that only look the same; and only who has a good link hears that', async () => {
  for (const [a, b] of [['Mila', 'МІLА'], ['Mila', 'M1la'], ['Zoë', 'zoe'], ['Host', 'Hоst'], ['Host', 'H0ST'], ['Morn', 'Mom'], ['Anna', 'Αnnа']]) assert.equal(foldName(a), foldName(b), a + ' ' + b); assert.notEqual(foldName('Mila'), foldName('Milo')); assert.notEqual(foldName('小云'), foldName('小雨'));
  const a = await invite(5), x = await come(a.code, 'Sterre'); for (const n of ['Sterre', 'STERRE', 'Stеrrе', 'Stérre', 'St\u200berre', 'Ste\u3164rre', 'Host', 'HОST', '主人']) await assert.rejects(come(a.code, n), code('name_taken'), n);
  await assert.rejects(come('A'.repeat(22), 'Sterre'), code('no_invite'), 'without a link nobody learns who plays'); assert.equal((await own('invites')).links.find(l => l.id === a.id).used, 1, 'a name that is taken costs no place');
  await own('guestOff', { id: x.id, only: true }); const b = await invite(1); assert.ok(await come(b.code, 'Sterre'), 'free again');
  const { cleanName } = await import('../../web/sky/echo/together.js'); for (const n of ['Mi\u200bla', 'Mi\u3164la', 'Mi\u034fla', 'Mi\ufe0fla']) { assert.equal(playName(n), 'Mila'); assert.equal(cleanName(n), 'Mila'); } assert.equal(playName('\u3164\u3164\u115f'), null);
});

T('the owner sees who of the guests is in the room now, by the mark of the room', async () => {
  const a = await invite(1), g = await come(a.code), q = (await own('invites')).links.find(l => l.id === a.id).guests[0]; assert.equal(q.mark, (await as_(g.key)('together')).who); assert.match(q.mark, /^[0-9a-f]{12}$/);
  for (const r of [await as_(g.key)('together'), await own('together', { with: 'guests' })]) assert.equal(r.with, 'guests'); assert.ok(!('with' in await own('together')) && !('with' in await as_('bo')('together')));
});

T('his own fights that are long over go at hello, two hundred at a time; nobody else\'s, and never those of a colleague', async () => {
  const a = await invite(2), x = await come(a.code), y = await come(a.code); for (const k of [x, y]) await as_(k.key)('start', { species: 'vonkel' });
  const fill = (home, id, n, done) => sql`insert into ${sql(home + '.echo_fights')} (id, staff_id, kind, vs, seed, data, at, done_at) select gen_random_uuid(), ${id}, 'wild', 'x', 1, '{}', now() - interval '9 days', ${done}::timestamptz from generate_series(1, ${n}::int)`, old = new Date(Date.now() - 4 * 864e5), n = async (home, id) => (await sql`select count(*)::int as n from ${sql(home + '.echo_fights')} where staff_id = ${id}`)[0].n;
  const was = await n('public', S.bo); await fill('echo_guest', x.id, 250, old); await fill('echo_guest', x.id, 3, null); await sql`update echo_guest.echo_fights set at = now() - interval '7 days' where staff_id = ${x.id} and done_at is null`; await fill('echo_guest', x.id, 2, new Date()); await sql`update echo_guest.echo_fights set at = now() - interval '7 days' where staff_id = ${x.id} and done_at > now() - interval '1 day'`; await fill('echo_guest', y.id, 5, old); await fill('public', S.bo, 5, old);
  await sql`insert into echo_guest.echo_duels (id, staff_id, kind, vs, seed, a, b, at, done_at) select gen_random_uuid(), ${x.id}, 'spar', 'x', 1, '{}', '{}', now(), ${old}::timestamptz from generate_series(1, 4)`;
  await as_(x.key)('hello'); assert.equal(await n('echo_guest', x.id), 55); await as_(x.key)('hello'); assert.equal(await n('echo_guest', x.id), 5); assert.equal((await sql`select count(*)::int as n from echo_guest.echo_duels where staff_id = ${x.id}`)[0].n, 0);
  await as_('bo')('hello'); assert.equal(await n('public', S.bo), was + 5); assert.equal(await n('echo_guest', y.id), 5); await sql`delete from public.echo_fights where vs = 'x' and staff_id = ${S.bo} and done_at = ${old}`;
});

T('weeks after somebody was removed the name and the game are empty, and the room still counts him', async () => {
  const a = await invite(2), x = await come(a.code, 'Vergeten'), y = await come(a.code); for (const k of [x, y]) await as_(k.key)('start', { species: 'vonkel' }); await own('guestOff', { id: x.id, only: true }); const left = async id => (await sql`select (select count(*) from echo_guest.echo_players where staff_id = ${id})::int + (select count(*) from echo_guest.echo_creatures where staff_id = ${id})::int as n`)[0].n, room = (await as_(y.key)('together')).room;
  await own('invites'); assert.equal(await left(x.id), 2, 'not yet'); await sql`update echo_guest.guests set removed_at = now() - interval '29 days' where id = ${x.id}`; await own('invites');
  assert.equal(await left(x.id), 0); const [r] = await sql`select name, active from echo_guest.guests where id = ${x.id}`; assert.deepEqual({ ...r }, { name: null, active: false }); assert.equal(await left(y.id), 2); assert.equal((await as_(y.key)('together')).room, room); await assert.rejects(sql`update echo_guest.guests set name = null where id = ${y.id}`, code('23514'));
});

T('a fight that was begun and never ended goes after eight days, also for who never says hello: at every hundredth question', async () => {
  const a = await invite(1), x = await come(a.code); await as_(x.key)('start', { species: 'vonkel' }); const n = async t => (await sql`select count(*)::int as n from ${sql('echo_guest.' + t)} where staff_id = ${x.id}`)[0].n;
  for (const d of [9, 7]) { await sql`insert into echo_guest.echo_fights (id, staff_id, kind, vs, seed, data, at) values (gen_random_uuid(), ${x.id}, 'wild', 'x', 1, '{}', now() - make_interval(days => ${d}))`; await sql`insert into echo_guest.echo_duels (id, staff_id, kind, vs, seed, a, b, at) values (gen_random_uuid(), ${x.id}, 'spar', 'x', 1, '{}', '{}', now() - make_interval(days => ${d}))`; }
  const set = v => sql`update echo_guest.tries set n = ${v} where who = ${'guest/' + x.id}`; await set(50); await as_(x.key)('me'); assert.deepEqual([await n('echo_fights'), await n('echo_duels')], [2, 2]); await set(99); await as_(x.key)('me'); assert.deepEqual([await n('echo_fights'), await n('echo_duels')], [1, 1]);
});

T('removed between the two questions: no name of a room; the owner has no row there and still gets it', async () => {
  const { makeGuests } = await import('../../supabase/functions/echo/guests.js'), G = makeGuests({ sql, secret: SECRET }), a = await invite(1), x = await come(a.code), me = await G.who(x.key); assert.ok((await G.room(me)).room); await own('guestOff', { id: x.id }); await assert.rejects(G.room(me), code('28000')); assert.ok((await G.hostRoom({ staff: S.own, name: 'Qebi', now: me.now })).room);
});

T('names: the alphabets we can compare, and no letters for sounds', async () => {
  for (const [a, b] of [['主人', '主入'], ['Hoħ', 'hoh'], ['Tŧƭ', 'ttt'], ['ĦOSŦ', 'Host']]) assert.equal(foldName(a), foldName(b), a); const a = await invite(5);
  for (const n of ['ミラちゃん', 'محمد', 'שלום', '민수', 'Mɪla', 'Mᴀla', 'Mꞁla', 'Mi٣la']) await assert.rejects(come(a.code, n), code('bad_name'), n); await assert.rejects(come(a.code, '主入'), code('name_taken')); await assert.rejects(come(a.code, 'Hosŧ'), code('name_taken'));
  for (const n of ['Žofie7', 'Ωmega', 'Юлия', '小雪']) assert.equal((await come(a.code, n)).name, n);
});

T('last online: a guest hears only of guests who play together, by play name and roughly; a colleague only of colleagues; who was removed is out of it', async () => {
  const a = await invite(3), [x, y, z] = [await come(a.code, 'Seena'), await come(a.code, 'Seenb'), await come(a.code, 'Seenc')]; for (const k of [x, y, z]) await as_(k.key)('start', { species: 'vonkel' }); for (const k of [x, y]) await as_(k.key)('seen'); await as_('bo')('seen'); await own('seen');
  const names = async k => (await as_(k)('seen')).seen.map(q => q.name), staff = (await sql`select name from public.staff`).map(r => r.name.split(' ')[0]), g = await names(x.key); assert.ok(g.includes('Seenb') && !g.includes('Seena') && !g.includes('Seenc'), String(g)); assert.ok(!g.some(n => staff.includes(n))); const c = await names('bo'); assert.ok(c.length && c.every(n => staff.includes(n)), String(c));
  for (const q of (await as_(x.key)('seen')).seen) { assert.deepEqual(Object.keys(q).sort(), ['ago', 'name']); assert.equal(q.ago % 3e5, 0); } await own('guestOff', { id: y.id, only: true }); assert.ok(!(await names(x.key)).includes('Seenb')); await as_(x.key)('seen', { off: true }); assert.ok(!(await names(z.key)).includes('Seena'));
});

T('the page of guests has names of its own: the styles of the game stay after it closes', async () => {
  const { readdirSync } = await import('node:fs'), W = new URL('../../web/', import.meta.url), mine = [...readFileSync(new URL('play/play.css', W), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/^\.([a-z-]+)|[,} ]\.([a-z-]+)/gm)].map(m => m[1] || m[2]).filter(c => !c.startsWith('is-')); assert.ok(mine.includes('playpage')); assert.ok(mine.every(c => c.startsWith('playpage')), String(mine));
  for (const f of readdirSync(new URL('sky/', W), { recursive: true }).filter(q => /\.(css|js)$/.test(q))) assert.ok(!readFileSync(new URL('sky/' + f, W), 'utf8').includes('playpage'), f);
});

T('what a guest reads about erasing is true: not played for 60 days is out, and 28 days later name and game are gone; also when only other guests, or only the owner, play', async () => {
  const l = await invite(3), [x, y, z] = [await come(l.code), await come(l.code), await come(l.code)], at = makeEcho({ sql, secret: SECRET, owners: [await mark(S.own)], since: () => '2026-01-01T00:00:00Z' }), as_ = token => (action, args = {}) => at({ token, action, args: { rid: `guest-rid-${N++}`, ...args } }), own = as_('own'), row = async g => (await sql`select name, active from echo_guest.guests where id = ${g.id}`)[0], games = async g => (await sql`select count(*)::int as n from echo_guest.echo_players where staff_id = ${g.id}`)[0].n;
  for (const g of [x, y, z]) await as_(g.key)('start', { species: 'vonkel' });
  await sql`update echo_guest.guests set last_seen = now() - interval '61 days' where id = ${x.id}`; await sql`update echo_guest.guests set last_seen = now() - interval '59 days' where id = ${y.id}`;
  await as_(z.key)('hello'); assert.deepEqual([await row(x), await row(y)], [{ name: x.name, active: false }, { name: y.name, active: true }]); assert.ok((await sql`select abs(extract(epoch from removed_at - (last_seen + interval '60 days'))) < 1 as is from echo_guest.guests where id = ${x.id}`)[0].is, 'out since day 60, not since today'); assert.equal(await games(x), 1); await assert.rejects(as_(x.key)('hello'), e => e.code === '28000');
  await sql`update echo_guest.guests set removed_at = now() - interval '27 days' where id = ${x.id}`; await as_(z.key)('hello'); assert.equal((await row(x)).name, x.name);
  await sql`update echo_guest.guests set removed_at = now() - interval '29 days' where id = ${x.id}`; await as_('bo')('hello'); assert.equal((await row(x)).name, x.name, 'a colleague never touches the tables of guests');
  await own('start', { species: 'vonkel' }).catch(() => {}); await own('hello'); assert.deepEqual(await row(x), { name: null, active: false }); assert.equal(await games(x), 0); assert.equal(await games(y), 1);
});

T('the switch and erasing: closed, or open without a day, nobody is erased for not playing; opened again with the day, everybody has sixty new days; an old day does erase', async () => {
  const l = await invite(3), g = await come(l.code), r = await come(l.code), row = async q => (await sql`select name, active from echo_guest.guests where id = ${q.id}`)[0]; await as_(g.key)('start', { species: 'vonkel' });
  let word_ = 'off'; const gate = () => gateOf(word_), e = makeEcho({ sql, secret: SECRET, owners: [await mark(S.own)], open: () => gate().open, since: () => gate().since }), day = n => 'on ' + new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
  await sql`update echo_guest.guests set last_seen = now() - interval '200 days' where id = ${g.id}`; await sql`update echo_guest.guests set active = false, removed_at = now() - interval '29 days' where id = ${r.id}`;
  await e({ token: 'own', action: 'hello' }); await e({ token: 'own', action: 'invites' }); assert.deepEqual(await row(g), { name: g.name, active: true }, 'closed for a long time'); assert.equal((await row(r)).name, null, 'who was removed is erased, also now');
  word_ = ''; await e({ token: 'own', action: 'hello' }); assert.deepEqual(await row(g), { name: g.name, active: true }, 'the day was forgotten'); await assert.rejects(e({ token: g.key, action: 'me' }), code('28000'));
  word_ = day(0); await e({ token: 'own', action: 'hello' }); assert.deepEqual(await row(g), { name: g.name, active: true }); word_ = day(59); await e({ token: 'own', action: 'hello' }); assert.ok((await row(g)).active, 'still time to come back'); assert.equal((await e({ token: g.key, action: 'me' })).name, g.name); assert.ok((await e({ token: g.key, action: 'hello' })).team, 'the game is still there');
  await sql`update echo_guest.guests set last_seen = now() - interval '200 days' where id = ${g.id}`; word_ = day(62); await e({ token: 'own', action: 'hello' }); assert.deepEqual(await row(g), { name: g.name, active: false }); assert.ok((await sql`select now() - removed_at between interval '1 day' and interval '4 days' as is from echo_guest.guests where id = ${g.id}`)[0].is, 'counted from the day it opened');
});
test('the secret as words: a mistake keeps it closed', () => {
  const now = Date.parse('2027-03-10T22:30:00Z'), g = v => gateOf(v, now); for (const v of [undefined, null, '', ' ']) assert.deepEqual(g(v), { open: true, since: null }); for (const v of ['off', ' OFF ', 'on', 'true', 'on 2027', 'on 2027-02-31', 'on 2027-13-01', 'on 2072-03-01', 'on 01-03-2027']) assert.deepEqual(g(v), { open: false, since: null }, v);
  assert.deepEqual(g(' On 2027-03-01 '), { open: true, since: '2027-03-01T00:00:00.000Z' }); assert.deepEqual(g('on 2027-03-11'), { open: true, since: new Date(now).toISOString() }, 'already tomorrow where you live');
});
T('an erased guest is gone everywhere: the name is in no table, also not in the answers another guest got', async () => {
  const l = await invite(2), a = await come(l.code), b = await come(l.code), A = as_(a.key), B = as_(b.key); for (const G of [A, B]) { await G('start', { species: 'vonkel' }); await G('seen'); await G('house'); }
  await sql`update echo_guest.echo_players set share = false`; // eight rivals are drawn: only these two
  for (const g of [a, b]) { const ids = [1, 2, 3].map(() => crypto.randomUUID()); for (const c of ids) await sql`insert into echo_guest.echo_creatures (id, staff_id, species, level, temper) values (${c}, ${g.id}, 'mosso', 5, 'calm')`; await sql`update echo_guest.echo_players set fight = ${ids}, share = true, data = jsonb_set(jsonb_set(data, '{team,fight}', ${sql.json(ids)}), '{share}', 'true') where staff_id = ${g.id}`; }
  const old = createCore(makeDb(sql, { guests: true }), undefined, null, { turns: true }), O = (action, args = {}) => old.run({ staff: b.id, action, args: { rid: `guest-rid-${N++}`, ...args }, now: Date.now() }); // 'rivals' and 'duel' are switched off in the service; kept right for who ever turns them on
  const has = v => JSON.stringify(v).includes(a.name), vs = 'r:' + a.id; assert.ok(has(await B('seen')), 'seen'); assert.ok(has(await B('houses')), 'houses'); assert.ok(has(await B('house', { visit: a.id })), 'house'); assert.ok(has(await O('rivals')), 'rivals');
  const rid = 'the-same-duel', first = await O('duel', { vs, rid }), again = await O('duel', { vs, rid }); assert.equal(first.name, a.name); assert.equal(again.duel, first.duel, 'no second duel'); assert.ok(!has(again));
  await sql`update echo_guest.guests set active = false, removed_at = now() - interval '29 days' where id = ${a.id}`; await B('hello');
  const tables = await sql`select tablename as t from pg_tables where schemaname = 'echo_guest'`; assert.equal(tables.length, 8); for (const { t } of tables) assert.equal((await sql`select count(*)::int as n from ${sql('echo_guest.' + t)} as q where q::text like ${'%' + a.name + '%'}`)[0].n, 0, t);
});
