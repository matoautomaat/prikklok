// ECHO ISLES: supabase/echo.sql and the Edge Function on a real Postgres of their own (started here, on its own port, thrown
// away afterwards; nothing online is touched). The rest of Prikklok's database is a small stand-in: staff and current_staff.
//   POSTGRES_JS=<folder of postgres@3.4.5>/src/index.js node --test tests/echo/server.test.mjs
// Without the postgres package or the programs of Postgres it skips itself.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { makeDb } from '../../supabase/functions/echo/db.js';
import { makeEcho, sayNo, MAX_BODY } from '../../supabase/functions/echo/server.js';
import { createCore, applyAnswer, emptyState } from '../../web/sky/echo/rules/core.js';
const OLD = { turns: true }; // the battles between animals are closed for players; what they left on Postgres is still tested
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { HABITAT } from '../../web/sky/echo/rules/habitat.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { rng } from '../../web/sky/echo/rules/rand.js';
import { HOMES, FINDS, SPOTS } from '../../web/sky/echo/rules/homes.js';
import { createField } from '../../web/sky/echo/rules/field.js';
import { freeOf } from '../../web/sky/echo/rules/spells.js';
import { joinIn } from './friends.mjs';

const LIB = '/usr/lib/postgresql', BIN = process.env.POSTGRES_BIN || (existsSync(LIB) ? join(LIB, readdirSync(LIB).sort((a, b) => b - a)[0], 'bin') : '');
const js = process.env.POSTGRES_JS ? pathToFileURL(process.env.POSTGRES_JS).href : 'postgres', postgres = (await import(js).catch(() => null))?.default;
const skip = !postgres ? 'the postgres package is not here (POSTGRES_JS)' : !BIN ? 'no Postgres here' : false;
const SQL = readFileSync(new URL('../../supabase/echo.sql', import.meta.url), 'utf8');
const SQL2 = readFileSync(new URL('../../supabase/echo2.sql', import.meta.url), 'utf8');
const SQL3 = readFileSync(new URL('../../supabase/echo3.sql', import.meta.url), 'utf8');
const code = c => e => { assert.equal(e.code, c, e.stack); return true; };

// Postgres does not want to be root: as root it runs in a user namespace of its own, so the folder needs no other rights
const as = (cmd, args) => (process.getuid() ? [cmd, args] : ['unshare', ['--user', '--map-user=1000', '--map-group=1000', cmd, ...args]]);
const S = {}; // who is who
let dir, server, sql, echo;
before(async () => {
  if (skip) return;
  dir = mkdtempSync(join(tmpdir(), 'echo-pg-'));
  const port = await new Promise(ok => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
  execFileSync(...as(join(BIN, 'initdb'), ['-D', join(dir, 'data'), '-U', 'postgres', '-A', 'trust', '--no-sync']), { stdio: 'ignore' });
  server = spawn(...as(join(BIN, 'postgres'), ['-D', join(dir, 'data'), '-p', String(port), '-h', '127.0.0.1', '-k', '', '-F']), { stdio: 'ignore' });
  S.url = `postgres://postgres@127.0.0.1:${port}/postgres`;
  sql = postgres(S.url, { prepare: false, max: 12, onnotice() {} });
  for (let n = 0; ; n++) try { await sql`select 1`; break; } catch (e) { if (n > 80) throw e; await new Promise(r => setTimeout(r, 100)); }
  await sql.unsafe(`
    create role anon; create role authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated; -- as Supabase does
    create schema app_private;
    create table public.staff (id uuid primary key default gen_random_uuid(), name text not null, active boolean not null default true, view_only boolean not null default false, token text);
    create function app_private.current_staff(p_token text) returns public.staff language plpgsql stable as $$
    declare v public.staff;
    begin
      select * into v from public.staff where token = p_token and active;
      if not found then raise exception using message = 'Your sign-in has expired. Please sign in again.', errcode = '28000'; end if;
      if v.view_only then raise exception using message = 'This account can only look at the overview.', errcode = 'P0001'; end if;
      return v;
    end $$;`);
  await sql.unsafe(SQL); await sql.unsafe(SQL); // twice does no harm
  await sql.unsafe(SQL2); await sql.unsafe(SQL2); await sql.unsafe(SQL3); await sql.unsafe(SQL3);
  echo = makeEcho({ sql });
  for (const [k, name] of Object.entries({ an: 'An Janssens', bo: 'Bo de Wit', cy: 'Cy Peeters', di: 'Di Maes', el: 'El Claes', fa: 'Fa Smet' })) S[k] = (await sql`insert into public.staff (name, token, view_only) values (${name}, ${k}, ${k === 'fa'}) returning id`)[0].id;
});
after(async () => {
  await sql?.end({ timeout: 2 });
  if (server) { const gone = new Promise(r => server.once('exit', r)); server.kill('SIGINT'); await gone; }
  if (dir) rmSync(dir, { recursive: true, force: true });
});
const T = (name, fn) => test(name, { skip }, fn);

// one player with the rules on a db; time and dice are ours, so it can be played again somewhere else
function player(db, staff, { seed = 7, at = 1.76e12 } = {}) {
  const core = createCore(db, undefined, null, OLD), R = rng(seed);
  const P = { db, staff, now: at, state: emptyState(), n: 0, async do(action, args = {}, wait = 4000) {
    P.now += wait;
    const a = await core.run({ staff, action, args: { rid: `rid-${seed}-${P.n++}`, ...args }, now: P.now, roll: R });
    P.state = applyAnswer(P.state, a);
    return a;
  } };
  return P;
}
const wilds = (P, f = () => true) => wildsAt(P.now + 4000, HOMES).filter(w => !P.state.gone.includes(w.id) && f(w));
const common = w => ['vonkel', 'porsela', 'bambas', 'mosso', 'vliero'].includes(w.species);
async function visit(P) { // a whole visit, every action in it; -> the answers
  const out = [], go = async (...x) => { const a = await P.do(...x); out.push(a); return a; };
  await go('hello'); await go('start', { species: 'vonkel' });
  for (const k of ['mosso', 'porsela', 'bambas']) await joinIn(P.db, P.staff, ++P.now, k); await go('hello');
  await assert.rejects(P.do('befriend', { wild: wilds(P, common)[0].id, taps: [40, -60, 90] }), code('gone')); // the old song, from an old page
  await go('gather', { ids: FINDS.slice(0, 14).map(f => f.id) });
  const ids = P.state.creatures.map(c => c.id);
  await go('team', { fight: ids.slice(0, 3), walk: ids.slice(1, 3) });
  await go('feed', { id: ids[0], n: 2 }); await go('pet', { id: ids[1] });
  const s = await go('spar', { wild: wilds(P)[0].id }); await go('duelEnd', { duel: s.duel, acts: [] });
  for (const vs of ['meadow1', 'grove1']) { const d = await go('duel', { vs }); await go('duelEnd', { duel: d.duel, acts: [[90, 0]] }, 40000); }
  await go('wonder', { id: 'giant' }); await go('share', { on: true });
  await go('place', { spot: SPOTS[0].id, item: P.state.things[0] ?? null });
  if (P.state.creatures.length > 3) await go('release', { id: P.state.creatures.at(-1).id });
  await go('rivals'); await go('hello');
  return out;
}

T('echo.sql only adds, and nobody but the function can reach the tables', async () => {
  const words = SQL.replace(/--.*$/gm, '').toLowerCase();
  assert.doesNotMatch(words, /\bdrop\b|\btruncate\b|\bdelete\s+from\b|\bupdate\b|\bgrant\b/);
  for (const m of words.matchAll(/alter table (\S+)/g)) assert.match(m[1], /^public\.echo_/);
  const t = await sql`select relname, relrowsecurity as rls from pg_class where relname in ('echo_players', 'echo_creatures', 'echo_duels') order by 1`;
  assert.deepEqual(t.map(r => [r.relname, r.rls]), [['echo_creatures', true], ['echo_duels', true], ['echo_players', true]]);
  assert.equal((await sql`select count(*)::int as n from pg_policies where tablename like 'echo_%'`)[0].n, 0);
  for (const role of ['anon', 'authenticated']) for (const table of ['echo_players', 'echo_creatures', 'echo_duels']) for (const what of ['select', 'insert', 'update', 'delete', 'truncate'])
    assert.equal((await sql`select has_table_privilege(${role}, ${'public.' + table}, ${what}) as may`)[0].may, false, `${role} ${what} ${table}`);
  await assert.rejects(sql.begin(async q => { await q.unsafe('set local role anon'); await q`select * from public.echo_players`; }), code('42501'));
});

T('who is not signed in, or may only look, gets nothing and leaves nothing', async () => {
  for (const token of ['wrong', '', undefined, 7, { a: 1 }]) await assert.rejects(echo({ token, action: 'hello' }), code('28000'));
  await assert.rejects(echo({ token: 'fa', action: 'hello' }), code('P0001'));
  await assert.rejects(echo({ token: 'an', action: 'constructor' }), code('bad')); await assert.rejects(echo({ token: 'an' }), code('bad')); await assert.rejects(echo(), code('28000'));
  assert.equal((await sql`select count(*)::int as n from public.echo_players`)[0].n, 0);
});

T('playing together: only who is signed in hears the name of today\'s channel, and nothing is written down', async () => {
  const both = makeEcho({ sql, secret: 'only-the-server-knows' }), count = async () => (await sql`select (select count(*) from public.echo_players)::int + (select count(*) from public.echo_creatures)::int as n`)[0].n, was = await count();
  const a = await both({ token: 'an', action: 'together' }), b = await both({ token: 'bo', action: 'together' }); assert.match(a.room, /^sky-[0-9a-f]{32}$/); assert.equal(a.room, b.room); assert.deepEqual([a.name, b.name], ['An', 'Bo']); assert.ok(a.until > a.now && a.until - a.now <= 864e5); assert.deepEqual(Object.keys(a).sort(), ['name', 'now', 'room', 'until', 'who']); assert.match(a.who, /^[0-9a-f]{12}$/); assert.notEqual(a.who, b.who); assert.equal((await both({ token: 'an', action: 'together' })).who, a.who);
  await assert.rejects(both({ token: 'wrong', action: 'together' }), code('28000')); await assert.rejects(both({ token: 'fa', action: 'together' }), code('P0001')); assert.equal((await echo({ token: 'an', action: 'together' })).room, null); assert.equal(await count(), was);
});

T('who fights what: the animals of an open ticket of somebody else, and nothing about him', async () => {
  const w = { id: 'meadow1.0.5', species: 'mosso', since: 1, until: 2 }, put = async (staff, near) => { await sql`insert into public.echo_players (staff_id, data) values (${staff}, ${sql.json({ near })}) on conflict (staff_id) do update set data = excluded.data, updated_at = now()`; };
  const db = makeDb(sql), ask = (staff, ...ids) => db.tx(staff, t => t.running(ids)); await put(S.el, [{ id: 'open-1', animals: [w, { ...w, id: 'meadow1.1.5' }] }, { id: 'open-2', at: 1, out: { won: true } }]);
  assert.deepEqual(await ask(S.di, w.id), [w]); assert.equal((await ask(S.di, w.id, 'meadow1.1.5', "x'; --")).length, 2); assert.deepEqual(await ask(S.di, 'meadow1.0.6'), []); assert.deepEqual(await ask(S.el, w.id), [], 'not your own');
  await put(S.el, [{ id: 'open-1', animals: [w], out: { won: false } }]); assert.deepEqual(await ask(S.di, w.id), []); for (const odd of [null, {}, 'x', [{}], [{ animals: 'x' }], [null]]) { await put(S.el, odd); assert.deepEqual(await ask(S.di, w.id), []); }
  await sql`delete from public.echo_players where staff_id in (${S.el}, ${S.di})`;
});

T('who beat it: what the service knows of the ticket of somebody else, and the same as in memory', async () => {
  const win = { id: 'open-1', from: 5, to: 9, ids: ['meadow1.0.5'] }, near = [{ id: 'open-1', out: { won: true } }, { id: 'open-2' }, { id: 'open-3', held: { r: {} } }], db = makeDb(sql), mem = memoryDb(), put = async (staff, data) => { await sql`insert into public.echo_players (staff_id, data) values (${staff}, ${sql.json(data)}) on conflict (staff_id) do update set data = excluded.data, updated_at = now()`; mem.S.players[staff] = JSON.parse(JSON.stringify(data)); };
  const sort = l => l.map(q => JSON.stringify([q.id, q.state ?? null, q.win ? [q.win.from, q.win.to, q.win.ids] : null])).sort(), ask = async (staff, ...ids) => { const a = sort(await db.tx(staff, t => t.won(ids))), b = sort(await mem.tx(staff, t => t.won(ids))); assert.deepEqual(a, b); return a; };
  await put(S.el, { felled: [win], near, hunts: [{ id: 'late-1' }], hunt: { id: '00000000-0000-4000-8000-000000000009' } }); assert.equal((await ask(S.di, 'open-1')).length, 2, 'the win, and that it is closed'); assert.deepEqual(await ask(S.di, 'open-2', 'open-3', 'late-1'), ['["late-1","open",null]', '["open-2","open",null]', '["open-3","held",null]']); assert.equal((await ask(S.di, '00000000-0000-4000-8000-000000000009')).length, 1);
  assert.deepEqual(await ask(S.el, 'open-1', 'open-2'), [], 'never your own'); assert.deepEqual(await ask(S.di, 'open-9', "x'; --"), []); for (const odd of [null, {}, 'x', [null], [{}]]) { await sql`update public.echo_players set data = ${sql.json({ felled: odd, near: odd, hunts: odd, hunt: odd })} where staff_id = ${S.el}`; assert.deepEqual(await db.tx(S.di, t => t.won(['open-1'])), []); }
  await sql`delete from public.echo_players where staff_id in (${S.el}, ${S.di})`;
});

T('a whole visit gives the same answers on Postgres as in memory', async () => {
  const words = list => { const seen = new Map(); return JSON.parse(JSON.stringify(list).replace(/"(c\d+|d\d+|[0-9a-f]{8}-[0-9a-f-]{27})"/g, (m, id) => { if (!seen.has(id)) seen.set(id, `"#${seen.size}"`); return seen.get(id); })); };
  const A = player(memoryDb(), 'me'), B = player(makeDb(sql), S.an), t0 = performance.now(), b = await visit(B), took = (performance.now() - t0) / b.length, a = await visit(A);
  assert.ok(b.length > 18); assert.deepEqual(words(b), words(a)); assert.deepEqual(words([B.state]), words([A.state]));
  const [row] = await sql`select rev, share, fight, data from public.echo_players where staff_id = ${S.an}`;
  assert.equal(row.rev, B.state.rev); assert.equal(row.share, true); assert.deepEqual(row.fight, B.state.team.fight);
  assert.equal(B.state.rev, b.length); console.log(`# ${took.toFixed(1)} ms per call`);
  // a new phone sees the same
  const again = await player(makeDb(sql), S.an, { at: B.now }).do('hello');
  assert.deepEqual(again.creatures, B.state.creatures); assert.deepEqual(again.team, B.state.team);
  // set free: gone from the game, still in the table
  const [left] = await sql`select count(*)::int as n from public.echo_creatures where staff_id = ${S.an} and left_at is not null`;
  assert.equal(left.n, b.some(x => x.left) ? 1 : 0);
});

// the second round: fights turn by turn, lanterns, stones, temples
async function outing(P) {
  const out = [], go = async (...x) => { const a = await P.do(...x); out.push(a); return a; };
  const fight = async (args, plan = () => null) => { const a = await go('fight', args, 30000), F = createField({ seed: a.seed, mine: a.mine, theirs: a.theirs, kind: a.kind, skill: a.skill }); assert.ok(!a.luck, 'no lantern in a fight'); while (!F.done) F.act(plan(F) ?? F.advice()); const e = await go('fightEnd', { fight: a.fight, choices: F.log }, 40000); assert.equal(e.how, F.result.how); return { a, F, e }; };
  await go('hello'); await go('start', { species: 'bambas' });
  for (const k of ['vonkel', 'mosso']) await joinIn(P.db, P.staff, ++P.now, k); await go('hello'); { const n = P.state.bag.lanterns.paper; await assert.rejects(P.do('catch', { wild: wilds(P, common)[0].id, lantern: 'paper', unseen: true }), code('gone')); await go('hello'); assert.equal(P.state.bag.lanterns.paper, n, 'nothing is taken'); assert.equal(P.state.creatures.length, 3); }
  await go('gather', { ids: ['s_meadow_reed1', 's_meadow_reed2', 's_meadow_quartz1', 's_meadow_quartz2'], by: P.state.creatures[0].id }); await go('craft', { make: 'paper', n: 2 }); await go('light', { lantern: 'paper', use: 'set', land: 'isles', at: [4.5, 0, -3] }); await go('light', { lantern: 'paper', use: 'lead' }); await go('light', { lantern: 'paper', use: 'set', land: 'castle', at: [1, 2, 3] }); await go('light', { take: 'l1' }); await go('hello'); assert.deepEqual(P.state.lamps, [{ id: 'l2', kind: 'paper', land: 'castle', at: [1, 2, 3] }]);
  for (let n = 0; n < 3; n++) { const w = wilds(P, w => common(w) && w.level < 5)[0]; await fight({ wild: w.id }); await go('rest'); }
  const c = P.state.creatures[0]; await go('team', { party: P.state.party.slice().reverse(), moves: { [c.id]: ['leafbrush', 'bamboostorm'] } }); await go('scan', { id: c.id }); await fight({ trainer: 'meadow.easy' }); await go('trial', { id: 'run_meadow', ms: 30500 }); await go('feed', { id: c.id }); await go('hello');
  return out;
}
T('fights, lanterns, stones and temples: the same on Postgres as in memory, and echo2.sql is as closed as the first', async () => {
  const words = list => { const seen = new Map(); return JSON.parse(JSON.stringify(list).replace(/"(c\d+|f\d+|[0-9a-f]{8}-[0-9a-f-]{27})"/g, (m, id) => { if (!seen.has(id)) seen.set(id, `"#${seen.size}"`); return seen.get(id); })); }; // as a value or as a key
  const at = 1.7605e12, [staff] = await sql`insert into public.staff (name, token) values ('Gi Smit', 'gi') returning id`, A = player(memoryDb(), 'me', { seed: 41, at }), B = player(makeDb(sql), staff.id, { seed: 41, at }), b = await outing(B), a = await outing(A); assert.deepEqual(words(b), words(a)); assert.deepEqual(words([B.state]), words([A.state]));
  const f = b.find(x => x.fight && x.seed !== undefined), twice = await B.do('fightEnd', { fight: f.fight, choices: [] }); assert.equal(twice.again, true); assert.equal(twice.how, b.find(x => x.fight === f.fight && x.how).how);
  await assert.rejects(player(makeDb(sql), S.an, { seed: 42, at: B.now }).do('fightEnd', { fight: f.fight, choices: [] }), code('gone')); for (const fight of ['nonsense', "' or 1=1 --"]) await assert.rejects(B.do('fightEnd', { fight, choices: [] }), code('gone'));
  const w = await B.do('fight', { wild: wilds(B, common)[0].id }), ends = await Promise.all(Array.from({ length: 5 }, (_, i) => createCore(makeDb(sql), undefined, null, OLD).run({ staff: staff.id, action: 'fightEnd', args: { fight: w.fight, choices: [{ leave: true }], rid: 'leave-' + i }, now: B.now + 1000 }))); assert.equal(ends.filter(e => !e.again).length, 1);
  assert.doesNotMatch(SQL2.replace(/--.*$/gm, '').toLowerCase(), /\bdrop\b|\btruncate\b|\bdelete\s+from\b|\bupdate\b|\bgrant\b/); const [t] = await sql`select relrowsecurity as rls from pg_class where relname = 'echo_fights'`; assert.equal(t.rls, true);
  for (const role of ['anon', 'authenticated']) for (const what of ['select', 'insert', 'update', 'delete']) assert.equal((await sql`select has_table_privilege(${role}, 'public.echo_fights', ${what}) as may`)[0].may, false);
});

T('the home of a visitor: two phones at the same moment, one companion; and the same answers as in memory', async () => {
  const P = player(makeDb(sql), S.bo, { seed: 12 }), core = createCore(makeDb(sql), undefined, null, OLD), at = () => (P.now += 1000), row = HABITAT.porsela, answers = [null, [2], [0, 1]], here = [[-20.2, 34.8], [-16.5, 42.2], [-19.3, 37.6]];
  await P.do('start', { species: 'bambas' }); const before = P.state.creatures.length;
  for (let i = 0; i < 3; i++) { const l = await Promise.all([0, 1, 2].map(k => core.run({ staff: S.bo, action: 'habitat', args: { id: 'porsela', do: 'step', visit: 0, step: i, answer: answers[i], at: here[i], rid: `step-${i}-${k}` }, now: at() }))); assert.equal(l.filter(a => !a.again).length, 1); assert.ok(l.every(a => a.homes.porsela.s === i + 1)); }
  const l = await Promise.all(Array.from({ length: 6 }, (_, k) => core.run({ staff: S.bo, action: 'habitat', args: { id: 'porsela', do: 'join', visit: 0, at: row.at, rid: 'join-' + k }, now: at() })));
  assert.equal(l.filter(a => a.joined).length, 1); assert.equal(new Set(l.map(a => a.creature.id)).size, 1);
  assert.equal((await sql`select count(*)::int as n from public.echo_creatures where staff_id = ${S.bo}`)[0].n, before + 1); await sql`delete from public.echo_creatures where staff_id = ${S.bo}`; await sql`delete from public.echo_players where staff_id = ${S.bo}`;
});
T('the same call again, or many at the same moment, never counts twice', async () => {
  const P = player(makeDb(sql), S.bo, { seed: 11 }), core = createCore(makeDb(sql), undefined, null, OLD), at = () => (P.now += 1000);
  await P.do('start', { species: 'bambas' });
  const find = FINDS.find(f => f.kind === 'crystal').id, before = P.state.bag.crystals;
  const got = await Promise.all(Array.from({ length: 8 }, (_, i) => core.run({ staff: S.bo, action: 'gather', args: { ids: [find], rid: 'many-' + i }, now: at() })));
  assert.equal(got.reduce((n, a) => n + a.found.length, 0), 1);
  const same = await Promise.all(Array.from({ length: 6 }, () => core.run({ staff: S.bo, action: 'feed', args: { id: P.state.creatures[0].id, n: 2, rid: 'feed-same' }, now: at() })));
  assert.equal(same.at(-1).bag.dumplings, P.state.bag.dumplings - 2); assert.equal(Math.max(...same.map(a => a.bag.crystals)), before + 1);
  const left = P.state.bag.dumplings - 2, eat = await Promise.allSettled(Array.from({ length: left + 4 }, (_, i) => core.run({ staff: S.bo, action: 'feed', args: { id: P.state.creatures[0].id, n: 1, rid: 'eat-' + i }, now: at() })));
  assert.equal(eat.filter(r => r.status === 'fulfilled').length, left); assert.ok(left >= 2 && eat.filter(r => r.status === 'rejected').every(r => r.reason.code === 'no_dumplings'));
  for (const k of ['mosso', 'vonkel']) await joinIn(P.db, P.staff, ++P.now, k); await P.do('hello');
  const d = await P.do('duel', { vs: 'meadow1' }), xp = async () => (await sql`select sum(level * 1000 + xp)::int as n from public.echo_creatures where staff_id = ${S.bo}`)[0].n;
  const ends = await Promise.all(Array.from({ length: 5 }, (_, i) => core.run({ staff: S.bo, action: 'duelEnd', args: { duel: d.duel, acts: [], rid: 'end-' + i }, now: at() })));
  assert.equal(ends.filter(a => !a.again).length, 1); assert.equal(new Set(ends.map(a => a.won)).size, 1);
  const was = await xp(); await core.run({ staff: S.bo, action: 'duelEnd', args: { duel: d.duel, acts: [] }, now: at() }); assert.equal(await xp(), was);
});

T('when it goes wrong halfway nothing has happened', async () => {
  const P = player(makeDb(sql), S.cy, { seed: 5 }); await P.do('start', { species: 'porsela' });
  const all = async () => JSON.stringify([await sql`select data, rev from public.echo_players where staff_id = ${S.cy}`, await sql`select * from public.echo_creatures where staff_id = ${S.cy}`]), was = await all();
  const real = makeDb(sql), broken = { tx: (staff, fn) => real.tx(staff, t => fn({ ...t, savePlayer: async () => { throw Error('cable pulled out'); } })) };
  await assert.rejects(player(broken, S.cy, { seed: 6, at: P.now }).do('gather', { ids: [FINDS[0].id] }), /cable/);
  await assert.rejects(P.do('feed', { id: P.state.creatures[0].id, n: 40 }), code('no_dumplings'));
  assert.equal(await all(), was);
});

T('colleagues: only who said yes, a first name and a team, and nobody touches what is somebody else\'s', async () => {
  const C = player(makeDb(sql), S.cy, { seed: 21, at: 1.7601e12 }), D = player(makeDb(sql), S.di, { seed: 22, at: 1.7601e12 });
  await D.do('start', { species: 'bambas' });
  for (const P of [C, D]) { await P.do('hello'); for (const k of ['mosso', 'porsela', 'vonkel'].slice(0, 3 - P.state.creatures.length)) await joinIn(P.db, P.staff, ++P.now, k); await P.do('hello'); assert.equal(P.state.creatures.length, 3); }
  const seen = async () => (await D.do('rivals')).rivals;
  assert.ok(!(await seen()).some(r => r.name === 'Cy')); await assert.rejects(D.do('duel', { vs: 'r:' + S.cy }), code('gone')); // off until she says yes
  await C.do('share', { on: true });
  const r = (await seen()).find(x => x.name === 'Cy');
  assert.deepEqual(Object.keys(r).sort(), ['done', 'id', 'name', 'team']); assert.equal(r.team.length, 3); assert.deepEqual(Object.keys(r.team[0]).sort(), ['hue', 'level', 'species', 'stage', 'temper']);
  assert.deepEqual(r.team.map(c => c.species), C.state.team.fight.map(id => C.state.creatures.find(c => c.id === id).species)); // in her order
  assert.ok(!JSON.stringify(await seen()).includes('Peeters')); assert.ok(!(await seen()).some(x => x.name === 'Di'));
  const d = await D.do('duel', { vs: r.id }); assert.ok([...d.a, ...d.b].every(c => c.level === d.a[0].level));
  await assert.rejects(C.do('duelEnd', { duel: d.duel, acts: [] }), code('gone')); // that battle is not hers
  await assert.rejects(C.do('release', { id: D.state.creatures[0].id }), code('not_yours')); await assert.rejects(C.do('feed', { id: D.state.creatures[0].id }), code('not_yours'));
  await D.do('duelEnd', { duel: d.duel, acts: [] }, 40000);
  C.now = D.now; const h = await C.do('hello'); assert.deepEqual(h.visits, { n: 1, got: { crystals: 1 } }); assert.equal((await C.do('hello')).visits, undefined);
  for (const vs of ['r:nobody', 'r:' + S.el, "r:' or 1=1 --", 'r:' + S.di]) await assert.rejects(D.do('duel', { vs }), code('gone'));
  await assert.rejects(D.do('duelEnd', { duel: 'nonsense', acts: [] }), code('gone'));
  await sql`update public.staff set active = false where id = ${S.cy}`; assert.ok(!(await seen()).some(x => x.name === 'Cy')); // no longer works here
});

T('the web address: index.ts itself, with the errors the app understands', async () => {
  let serve; const made = [];
  globalThis.Deno = { env: { get: k => (k === 'SUPABASE_DB_URL' ? S.url : undefined) }, serve: f => { serve = f; } };
  globalThis.__pg = (url, o) => { const q = postgres(url, o); made.push(q); return q; };
  const hooks = registerHooks({ resolve: (s, c, next) => (s === 'npm:postgres@3.4.5' ? { url: 'data:text/javascript,export default (...a) => globalThis.__pg(...a)', shortCircuit: true } : next(s, c)) });
  await import('../../supabase/functions/echo/index.ts'); hooks.deregister();
  const post = async (body, o = {}) => { const r = await serve(new Request('http://x/echo', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), ...o })); return { status: r.status, body: await r.json(), cors: r.headers.get('access-control-allow-origin') }; };
  try {
    assert.equal((await serve(new Request('http://x/echo', { method: 'OPTIONS' }))).headers.get('access-control-allow-methods'), 'POST, OPTIONS');
    assert.equal((await serve(new Request('http://x/echo'))).status, 405);
    const hi = await post({ token: 'el', action: 'hello' }); assert.equal(hi.status, 200); assert.equal(hi.cors, '*'); assert.equal(hi.body.started, false); assert.ok(Math.abs(hi.body.now - Date.now()) < 5000);
    const st = await post({ token: 'el', action: 'start', args: { species: 'vonkel', rid: 'abcd1' } }); assert.equal(st.body.creature.species, 'vonkel');
    assert.deepEqual((await post({ token: 'el', action: 'start', args: { species: 'vonkel', rid: 'abcd1' } })).body.creature, st.body.creature);
    assert.deepEqual((({ status, body }) => ({ status, body }))(await post({ token: 'el', action: 'grow', args: { id: st.body.creature.id } })), { status: 400, body: { code: 'not_ready', message: 'not_ready' } });
    assert.equal((await post({ token: 'no', action: 'hello' })).status, 401); assert.equal((await post({ token: 'no', action: 'hello' })).body.code, '28000'); assert.equal((await post({ token: 'fa', action: 'hello' })).status, 403);
    assert.equal((await post('{ not json')).status, 400); assert.equal((await post('null')).status, 401); assert.equal((await post('"' + 'x'.repeat(MAX_BODY) + '"')).status, 413);
    // Exercise both public actions on the entry point itself, using real
    // request parsing, identity, PostgreSQL and the bundled course.
    const C = makeCourse(), [w] = wildsAt(Date.now(), HOMES), h = C.homes.find(v => v.id === w.home), foe = { id: w.id, x: h.x, y: h.y, z: h.z, yaw: 0 };
    const hunt = async (enemies, player) => (await post({ token: 'el', action: 'hunt', args: { land: 'isles', version: HUNT_VERSION, map: C.seed, player, enemies } }));
    // the bosses are not open in real time yet (server.js: verifiedHunts)
    const boss = await hunt([{ id: 'raijin', boss: 'raijin', x: 54, y: 2.4, z: -20, yaw: 0 }], { x: 54, y: 2.4, z: -13.6, yaw: Math.PI });
    assert.deepEqual([boss.status, boss.body.code], [400, 'locked']);
    // a roaming animal is: the bundled ground answers, and walking away costs nothing
    const open = await hunt([foe], { x: h.x + 1, y: h.y, z: h.z, yaw: 0 });
    assert.equal(open.status, 200, JSON.stringify(open.body));
    const left = await post({ token: 'el', action: 'huntEnd', args: { hunt: open.body.hunt, retreat: true } });
    assert.deepEqual([left.status, left.body.how, left.body.won], [200, 'left', false]);
    for (const args of [null, [], 'x', 5]) { const r = await post({ token: 'el', action: 'feed', args }); assert.equal(r.status, 400, JSON.stringify(r.body)); assert.ok(['bad', 'not_yours'].includes(r.body.code)); }
  } finally { for (const q of made) await q.end({ timeout: 1 }); delete globalThis.Deno; delete globalThis.__pg; }
  const log = []; // nothing from inside ever leaves the server
  assert.deepEqual(sayNo(Object.assign(Error('column "secret" of 10.0.0.1'), { code: '42703' }), (...x) => log.push(x)), { status: 400, body: { code: 'refused', message: 'refused' } });
  for (const c of ['40P01', '55P03', '57014', '08006', 'ECONNREFUSED', 'CONNECTION_CLOSED', 'CONNECT_TIMEOUT']) assert.deepEqual(sayNo(Object.assign(Error('x'), { code: c }), () => {}), { status: 503, body: { code: 'busy' } }, c);
  assert.equal(log.length, 1);
});

T('real-time ledger: concurrent claims for one won fight, cross-player ownership and reconnect', async () => {
  const { beginCombat } = await import('../../web/sky/combat/profile_record.js');
  const { BY_ID } = await import('../../web/sky/echo/rules/species.js');
  const C = makeCourse();
  const game = makeEcho({ sql, roll: () => .1 });
  const G = { do: (action, args) => game({ token: 'hunter', action, args }) };
  await sql`insert into public.staff (name, token) values ('Tester', 'hunter')`;
  await G.do('start', { species: 'porsela' });
  const disabled = makeEcho({ sql, realtime: null });
  await assert.rejects(disabled({ token: 'hunter', action: 'hunt' }), code('locked'));
  await assert.rejects(echo({ token: 'hunter', action: 'hunt' }), code('bad'));
  for (const round of [1, 2]) {
    const { now, gone, bag, creatures } = await G.do('hello');
    const wild = wildsAt(now, C.homes).find(w => w.area === 'meadow' && BY_ID[w.species].rarity === 'common' && !gone.includes(w.id));
    const { x, y, z } = C.homes.find(h => h.id === wild.home);
    const player = { x, y, z: z + 1.8, yaw: Math.PI, vx: 0, vy: 0, vz: 0, ground: true };
    const enemies = [{ id: wild.id, x, y, z, yaw: 0 }];
    let request;
    const transport = { do(action, args) {
      if (action === 'huntEnd') { request = JSON.parse(JSON.stringify(args)); return Promise.resolve({ ok: true }); }
      return G.do(action, args);
    } };
    const duel = await beginCombat(transport, { C, player, enemies });
    for (let i = 0; i < 3600 && !duel.F.result; i++) { // a minute: whoever lives in the meadow now may have more life than 25 seconds of blows take
      duel.step({ attack: i % 14 === 0, skill: i === 68 ? 1 : 0, held: i >= 68 && i < 132 ? 1 : 0 });
    }
    assert.equal(duel.F.result, 'win'); await duel.finish();
    assert.equal(typeof request.tape, 'string');
    assert.ok(JSON.stringify({ token: 'hunter', action: 'huntEnd', args: request }).length <= MAX_BODY);
    // The test loop advances instantly. Move only this fixture's start time to match.
    await sql`update public.echo_fights set at = at - interval '30 seconds' where id = ${duel.hunt}`;
    await assert.rejects(game({ token: 'an', action: 'huntEnd', args: request }), code('gone'));
    await assert.rejects(G.do('huntEnd', { ...request, taps: [0, 0, 0] }), code('bad')); // no catching in a fight
    const answers = await Promise.all(Array.from({ length: 5 }, (_, i) => G.do('huntEnd', { ...request, rid: duel.hunt + '-' + i })));
    assert.equal(answers.filter(a => !a.again).length, 1);
    const result = answers.find(a => !a.again), hello = await G.do('hello');
    assert.equal(hello.bag.crystals, bag.crystals); assert.equal(hello.creatures.length, creatures.length);
    assert.equal(hello.hero.catches, 0); assert.equal(hello.hero.wins, round);
    assert.ok(answers.every(a => !a.creature && a.loot === result.loot)); assert.deepEqual(hello.bag, result.bag);
    assert.ok(Object.values(result.got.stones).reduce((a, b) => a + b) <= 2);
    assert.deepEqual(result.hero, hello.hero);
    assert.ok(hello.gone.includes(wild.id));
  }
});

T('the skill tree on Postgres: two phones learn at the same moment, a request sent twice, and one that asks too much', async () => {
  const engine = async () => (await import('../../supabase/functions/echo/sky/combat/profile_server.js')).serverEngine, core = createCore(makeDb(sql), undefined, engine), P = player(makeDb(sql), S.el); await P.do('hello'); let n = 0;
  const go = (args, rid = 'tree-pg-' + ++n) => core.run({ staff: S.el, action: 'hero', args: { rid, ...args }, now: P.now += 100, roll: () => .5 });
  await go({ enter: true });
  for (let round = 0; round < 6; round++) {
    const all = await Promise.allSettled([go({ tree: { hand: 1 } }), go({ tree: { tough: 1 } }), go({ tree: { hand: 1, tough: 1 } }), go({ equip: round % 2 ? 'staff0' : 'bow0' }), go({ skills: [16, 1, 19] }), go({ tree: { 1: 2 } }, 'tree-pg-same' + round), go({ tree: { 1: 2 } }, 'tree-pg-same' + round)]);
    assert.deepEqual(all.map(q => q.status === 'fulfilled'), [true, true, false, true, true, true, true]); assert.equal(all[2].reason.code, 'not_ready');
    const h = (await go({ enter: true })).hero; assert.equal(freeOf(h), 0, 'one point at level 1, whoever was first'); assert.equal(Object.keys(h.tree).length, 1); assert.equal(h.gear.weapon, round % 2 ? 'staff0' : 'bow0'); assert.equal(h.skills.length, 4); assert.equal(h.v, 2);
    assert.deepEqual((await go({ tree: {} })).hero.tree, {});
  }
});

T('the story form on Postgres: the level of Ashyoke comes from the open ticket of the friend who still needs the key (rules/story_form.js)', async () => {
  const { makeCourse: peak } = await import('../../web/sky/places/peak.js'), engine = async () => (await import('../../supabase/functions/echo/sky/combat/profile_server.js')).serverEngine;
  const core = createCore(makeDb(sql), undefined, engine), who = [[S.el, 22], [S.di, 24]], map = peak().seed; let now = Date.now(), n = 0;
  const go = (staff, action, args) => core.run({ staff, action, args: { rid: 'story-pg-' + ++n, ...args }, now: now += 1000, roll: () => .5 });
  await sql`delete from public.echo_players where staff_id in (${S.el}, ${S.di})`;
  for (const [staff, level] of who) { await go(staff, 'start', { species: 'porsela' }); await go(staff, 'hero', { enter: true }); await sql`update public.echo_players set data = jsonb_set(data, '{hero,level}', ${sql.json(level)}) where staff_id = ${staff}`; }
  const him = async staff => { await go(staff, 'lair', { id: 'ashyoke' }); return (await go(staff, 'hunt', { ready: true, land: 'peak', version: HUNT_VERSION, map, ids: ['ashyoke'] })).setup.animals[0].level; };
  assert.equal(await him(S.di), 26, 'alone'); assert.equal(await him(S.el), 24); assert.equal(await him(S.di), 24, 'the lowest who needs the key');
  await sql`update public.echo_players set data = jsonb_set(data, '{tales}', '{"snow":{"key":1}}'::jsonb) where staff_id = ${S.di}`; assert.equal(await him(S.di), 24, 'who only helps: at least his own level less eight, or that of the friend');
  await sql`delete from public.echo_players where staff_id in (${S.el}, ${S.di})`;
});

T('the wishes in Chen\'s Garden on Postgres: twice at the same moment pays once, an old save knows nothing of them (rules/orders.js)', async () => {
  const { makeUp } = await import('../sky/orders/make.mjs'), { DISHES } = await import('../../web/sky/echo/rules/cook.js'), { PAY, xpFor } = await import('../../web/sky/echo/rules/orders.js'), core = createCore(makeDb(sql), undefined, async () => (await import('../../supabase/functions/echo/sky/combat/profile_server.js')).serverEngine); let now = Date.now(), n = 0;
  const go = (action, args) => core.run({ staff: S.el, action, args: { rid: 'orders-pg-' + ++n, ...args }, now, roll: () => .3 }), order = (what, more) => go('order', { do: what, ...more }); await sql`delete from public.echo_players where staff_id = ${S.el}`; await go('start', { species: 'porsela' }); await go('hero', { enter: true }); await sql`update public.echo_players set data = data - 'orders' where staff_id = ${S.el}`;
  now += (await order('in')).wait; const q = (await order('ask')).fresh, dish = Object.keys(DISHES).find(k => DISHES[k].thing === q.thing), t = (await order('cook', { dish })).ticket, m = makeUp(dish, t.seed, t.level, 3); now += m.ms + 2000;
  const all = await Promise.allSettled([1, 2, 3].map(() => order('bring', { id: q.id, ticket: t.id, log: m.log }))); assert.equal(all.filter(a => a.status === 'fulfilled').length, 1); assert.ok(all.every(a => a.status === 'fulfilled' || a.reason.code === 'gone')); const [{ data }] = await sql`select data from public.echo_players where staff_id = ${S.el}`; assert.equal(data.coins, PAY[3].coins); assert.equal(data.hero.xp, xpFor(1, 3)); assert.deepEqual(data.orders.open, []); assert.equal(data.orders.pan, null); assert.ok(JSON.stringify({ do: 'bring', log: m.log }).length < MAX_BODY);
  await sql`delete from public.echo_players where staff_id = ${S.el}`;
});

T('last seen: only who plays together, a first name and the time the game was last saved; who left or only looks is not in it', async () => {
  const ids = {}; for (const [k, name] of Object.entries({ seen1: 'Uma Stevens', seen2: 'Vic Wouters', seen3: 'Wes Peters' })) ids[k] = (await sql`insert into public.staff (name, token) values (${name}, ${k}) returning id`)[0].id;
  const ask = (token, action, args = {}) => echo({ token, action, args: { rid: 'seen-' + token + '-' + action + Math.random().toString(36).slice(2, 8), ...args } }); for (const k of ['seen1', 'seen2', 'seen3']) await ask(k, 'start', { species: 'porsela' });
  const names = async k => (await ask(k, 'seen')).seen.filter(q => ['Uma', 'Vic', 'Wes'].includes(q.name)); assert.deepEqual(await names('seen1'), []); await sql`update public.echo_players set updated_at = now() - interval '3 days 1 hour' where staff_id = ${ids.seen1}`; assert.deepEqual(await names('seen2'), [{ name: 'Uma', ago: 3 * 864e5 }]);
  assert.deepEqual(await names('seen1'), [{ name: 'Vic', ago: 0 }]); await ask('seen2', 'seen', { off: true }); assert.deepEqual(await names('seen1'), []); await ask('seen2', 'seen'); await sql`update public.staff set active = false where id = ${ids.seen2}`; assert.deepEqual(await names('seen1'), []);
});

test('board games (echo3.sql): two sit at one table, both moving at once goes wrong for nobody, and what is old is swept', { skip }, async () => {
  const B = (token, args) => echo({ token, action: 'board', args }); for (const t of ['an', 'bo']) await echo({ token: t, action: 'start', args: { species: 'bambas' } }).catch(() => {});
  const a = (await B('an', { do: 'open', g: 'chess' })).table, j = await Promise.all([B('bo', { do: 'join', id: a.id }), B('bo', { do: 'join', id: a.id })]); assert.ok(!j[0].table.open); const w = j[0].table.me ? ['an', 'bo'] : ['bo', 'an'];
  const r = await Promise.all([B(w[0], { do: 'move', id: a.id, n: 0, m: 12 + 28 * 64 }), B(w[0], { do: 'move', id: a.id, n: 0, m: 11 + 27 * 64 }), B(w[1], { do: 'move', id: a.id, n: 0, m: 52 + 36 * 64 })]); const l = (await B(w[1], { do: 'look' })).table; assert.equal(l.n, 1, 'one of them counts'); assert.equal(l.me, 1); assert.ok(r.every(q => !JSON.stringify(q).includes(S.an)));
  await assert.rejects(sql.begin(async q => { await q`set local role authenticated`; await q`select * from public.echo_boards`; }), code('42501')); await sql`update public.echo_boards set updated_at = now() - interval '3 days' where id = ${a.id}`; await echo({ token: 'di', action: 'start', args: { species: 'bambas' } }).catch(() => {}); await B('di', { do: 'open', g: 'chess' }); assert.equal((await sql`select count(*)::int as n from public.echo_boards where id = ${a.id}`)[0].n, 0);
});
