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
import { makeEcho, sayNo, togetherToday } from '../../supabase/functions/echo/server.js';
import { callerOf, isGuestKey, playName, LIMITS } from '../../supabase/functions/echo/guests.js';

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
const come = (code, name = 'Mila', o = once(), from = '') => echo({ action: 'join', args: { code, name, once: o } }, from);
const invite = async () => (await own('invite')).made;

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
  const a = await own('invite'); assert.match(a.made.code, /^[A-Za-z0-9_-]{22}$/); assert.equal(a.links[0].id, a.made.id); assert.equal(a.links[0].max, 5); assert.ok(Math.abs(a.links[0].until - a.links[0].at - 14 * 864e5) < 2000);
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
  const a = await invite(), six = await Promise.allSettled(Array.from({ length: 6 }, (_, i) => come(a.code, 'Gast' + i))); assert.equal(six.filter(r => r.status === 'fulfilled').length, 5); answers.add(JSON.stringify(sayNo(six.find(r => r.reason).reason)));
  assert.equal(new Set(six.filter(r => r.value).map(r => r.value.key)).size, 5); assert.equal((await own('invites')).links.find(l => l.id === a.id).used, 5); S.five = six.filter(r => r.value).map(r => r.value);
  const b = await invite(); await sql`update echo_guest.invites set expires_at = now() - interval '1 second' where id = ${b.id}`; answers.add(await say(() => come(b.code)));
  const c = await invite(); await own('inviteOff', { id: c.id }); answers.add(await say(() => come(c.code)));
  for (const k of ['A'.repeat(22), '', null, 7, {}, "'; --", 'x'.repeat(9999)]) answers.add(await say(() => come(k)));
  answers.add(await say(() => come(a.code, 'Mila', 'short')));
  assert.deepEqual([...answers], [JSON.stringify({ status: 400, body: { code: 'no_invite', message: 'no_invite' } })]);
  for (const k of [a.code, 'A'.repeat(22)]) await assert.rejects(come(k, '!'), code('bad_name')); // the name first: that says nothing about the link either
});

T('the answer got lost: the same phone asks again and is the same guest, also when the link is full by now', async () => {
  const a = await invite(), o = once(), [x, y] = await Promise.all([come(a.code, 'Noor', o), come(a.code, 'Noor', o)]); assert.deepEqual(x, y); assert.equal((await own('invites')).links.find(l => l.id === a.id).used, 1);
  for (let i = 0; i < 4; i++) await come(a.code, 'Vol'); assert.equal((await come(a.code, 'Noor', o)).key, x.key); await assert.rejects(come(a.code, 'Laat'), code('no_invite'));
});

T('a guest who is removed is out at once, with the link that brought him in; the others stay', async () => {
  const a = await invite(), o = once(), x = await come(a.code, 'Weg', o), y = await come(a.code, 'Blijf'); await as_(x.key)('start', { species: 'vonkel' });
  const r0 = await as_(y.key)('together'); const l = await own('guestOff', { id: x.id }); assert.ok(!JSON.stringify(l).includes(x.id));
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
  await sql`truncate echo_guest.tries`; for (let i = 0; i < LIMITS.mine; i++) await assert.rejects(come('A'.repeat(22), 'Mila', once(), '10.1.2.3'), code('no_invite')); await assert.rejects(come(a.code, 'Mila', once(), '10.1.2.3'), code('slow')); assert.ok(await come(a.code, 'Ander', once(), '10.1.2.4'));
  const rows = await sql`select who from echo_guest.tries`; assert.ok(rows.every(r => !r.who.includes('10.1')) && rows.length === 3); await sql`update echo_guest.tries set n = ${LIMITS.all} where who = 'all'`; await assert.rejects(come(a.code, 'Mila', once(), '10.1.2.5'), code('slow'));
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
