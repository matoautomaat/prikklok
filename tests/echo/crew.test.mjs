// THE PARTY (web/sky/echo/rules/crew.js): friends who do the stories of the princesses together. Every test runs twice: on the db in memory and on a real Postgres of its own
// (started here, thrown away afterwards; nothing online is touched). All players are invented.
//   POSTGRES_JS=<folder of postgres@3.4.5>/src/index.js node --test tests/echo/crew.test.mjs
import test, { before, after } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { execFileSync, spawn } from 'node:child_process'; import { createServer } from 'node:net'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { pathToFileURL } from 'node:url';
import { makeDb } from '../../supabase/functions/echo/db.js'; import { makeEcho, togetherToday } from '../../supabase/functions/echo/server.js';
import { createCore, applyAnswer, emptyState } from '../../supabase/functions/echo/rules/core.js'; import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { ASK, IDLE, MOST } from '../../web/sky/echo/rules/crew.js'; import { STORIES, marksOf, storyOf } from '../../web/sky/echo/rules/crew_story.js';
import { AT, DAY, FIRST, LATER, SOON, goSnow } from '../../web/sky/echo/rules/snow.js'; import { AT as RAT, FIRST as RFIRST, FLAMES, goRose, CLIMB } from '../../web/sky/echo/rules/rose.js'; import { TALE } from '../../web/sky/echo/rules/tales.js'; import { HOMES, fell } from '../../web/sky/echo/rules/tale_foes.js'; import { HUNT_PART } from '../../web/sky/echo/rules/hunt.js';

const LIB = '/usr/lib/postgresql', BIN = process.env.POSTGRES_BIN || (fs.existsSync(LIB) ? join(LIB, fs.readdirSync(LIB).sort((a, b) => b - a)[0], 'bin') : ''), postgres = (await import(process.env.POSTGRES_JS ? pathToFileURL(process.env.POSTGRES_JS).href : 'postgres').catch(() => null))?.default, real = !!postgres && !!BIN;
const as = (cmd, a) => (process.getuid() ? [cmd, a] : ['unshare', ['--user', '--map-user=1000', '--map-group=1000', cmd, ...a]]), code = c => e => { assert.equal(e.code, c, e.stack); return true; }, copy = o => JSON.parse(JSON.stringify(o));
let dir, server, sql;
before(async () => {
  if (!real) return; dir = fs.mkdtempSync(join(tmpdir(), 'crew-pg-')); const port = await new Promise(ok => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
  execFileSync(...as(join(BIN, 'initdb'), ['-D', join(dir, 'data'), '-U', 'postgres', '-A', 'trust', '--no-sync']), { stdio: 'ignore' }); server = spawn(...as(join(BIN, 'postgres'), ['-D', join(dir, 'data'), '-p', String(port), '-h', '127.0.0.1', '-k', '', '-F']), { stdio: 'ignore' });
  sql = postgres(`postgres://postgres@127.0.0.1:${port}/postgres`, { prepare: false, max: 12, onnotice() {} }); for (let n = 0; ; n++) try { await sql`select 1`; break; } catch (e) { if (n > 80) throw e; await new Promise(r => setTimeout(r, 100)); }
  await sql.unsafe(`create role anon; create role authenticated; create schema app_private;
    create table public.staff (id uuid primary key default gen_random_uuid(), name text not null, active boolean not null default true, view_only boolean not null default false, token text);
    create function app_private.current_staff(p_token text) returns public.staff language sql stable as $$ select * from public.staff where token = p_token and active $$;`);
  for (const f of ['echo', 'echo2', 'echo3']) await sql.unsafe(fs.readFileSync(new URL(`../../supabase/${f}.sql`, import.meta.url), 'utf8'));
});
after(async () => { await sql?.end({ timeout: 2 }); if (server) { const gone = new Promise(r => server.once('exit', r)); server.kill('SIGINT'); await gone; } if (dir) fs.rmSync(dir, { recursive: true, force: true }); });

const NAMES = ['An Testman', 'Bo Testman', 'Cy Testman', 'Di Testman', 'El Testman'], MARKS = ['aa', 'bb', 'cc', 'dd', 'ee'].map(k => k.repeat(6)); let rids = 0;
async function world(kind, n = 2, { on = true } = {}) {
  const G = { now: Date.now(), kind }, ids = []; if (kind === 'postgres') { await sql`delete from public.echo_players`; await sql`delete from public.staff`; for (let i = 0; i < n; i++) ids.push((await sql`insert into public.staff (name, token) values (${NAMES[i]}, ${'t' + i}) returning id`)[0].id); G.db = makeDb(sql); } else { for (let i = 0; i < n; i++) ids.push('p' + i); G.db = memoryDb({ people: Object.fromEntries(ids.map((id, i) => [id, NAMES[i].split(' ')[0]])) }); }
  const core = createCore(G.db); G.P = ids.map((id, i) => { const P = { id, mark: MARKS[i], state: emptyState(), async go(action, args = {}) { G.now += 300; const a = await core.run({ staff: id, mark: P.mark, action, args: { rid: 'r' + ++rids + '-crew', ...args }, now: G.now, roll: () => .4 }); P.state = applyAnswer(P.state, a); return a; }, crew: (d, more) => P.go('crew', { do: d, ...more }),
    snow: (d, more) => P.go('snow', { do: d, ...more }), rose: (d, more) => P.go('rose', { do: d, ...more }), code: (...a) => P.go(...a).then(() => null, e => e.code) }; return P; });
  G.save = async P => (kind === 'postgres' ? (await sql`select data from public.echo_players where staff_id = ${P.id}`)[0].data : copy(G.db.S.players[P.id]));
  G.edit = async (P, f) => { const p = await G.save(P); f(p); if (kind === 'postgres') await sql`update public.echo_players set data = ${sql.json(p)} where staff_id = ${P.id}`; else G.db.S.players[P.id] = p; };
  G.slept = async (P, ms) => { if (kind === 'postgres') await sql`update public.echo_players set updated_at = now() - make_interval(secs => ${ms / 1000}) where staff_id = ${P.id}`; else await G.edit(P, p => { p.pace.at -= ms; }); };
  for (const P of G.P) { await P.go('hello'); await P.go('start', { species: 'bambas' }); if (on) await P.go('seen'); } G.join = async (A, B) => { await A.crew('ask', { who: B.mark }); return B.crew('join', { who: A.mark }); };
  G.key = P => G.edit(P, p => { (p.tales ??= {}).snow = { key: 1 }; }); return G;
}
const T = (name, fn) => { for (const kind of ['memory', 'postgres']) test(`${name} (${kind})`, { skip: kind === 'postgres' && !real ? 'no Postgres here' : false }, () => fn(kind)); };
const snowOf = async (G, P) => (await G.save(P)).tales?.snow ?? {}, news = async (G, P) => ((await G.save(P)).crew?.news ?? []).map(n => `${n.q}.${n.m}`);

T('an invitation and a yes: both are in it, by first name, mark and land, and no number of anybody is ever sent', async kind => {
  const G = await world(kind), [A, B] = G.P; const a = await A.crew('ask', { who: B.mark }); assert.equal(a.asked[0].who, B.mark); assert.equal(a.crew, undefined, 'alone there is no party'); assert.equal((await A.crew('ask', { who: B.mark })).again, true);
  const seen = await B.crew('look', { land: 'haunt' }); assert.deepEqual(seen.asks.map(q => [q.who, q.name]), [[A.mark, 'An']]); const j = await B.crew('join', { who: A.mark }); assert.deepEqual(j.mates.map(m => [m.who, m.name, m.on]), [[A.mark, 'An', true]]);
  await B.crew('look', { land: 'haunt' }); const look = await A.crew('look', { land: 'peak' }); assert.deepEqual(look.mates.map(m => [m.who, m.name, m.land]), [[B.mark, 'Bo', 'haunt']]); assert.deepEqual(A.state.crew, { news: [] }); assert.deepEqual(look.asked, []);
  const sent = JSON.stringify([a, seen, j, look, A.state, B.state, await A.go('hello'), await B.go('hello')]); for (const P of G.P) assert.ok(!sent.includes(`"${P.id}"`)); assert.ok(!sent.includes((await G.save(A)).crew.id)); assert.ok(!sent.includes('Testman'));
});
T('a page of before: it gets a part it does not know, and nothing else changes; an old save opens', async kind => {
  const G = await world(kind), [A, B] = G.P; await G.edit(A, p => { delete p.mark; delete p.crew; delete p.asks; delete p.tales; }); const a = await A.go('hello'); assert.equal(a.crew, null); assert.ok(!('mates' in a)); assert.equal((await G.save(A)).mark, A.mark);
  await G.join(A, B); await G.key(A); await G.key(B); await A.snow('open', { at: AT.cage }); const b = await B.go('feed', { id: B.state.creatures[0].id, n: 1 }); assert.equal(b.tales.snow.e, 1, 'the step of a friend goes along with whatever you ask'); assert.ok(!('tales' in await B.go('feed', { id: B.state.creatures[0].id, n: 1 })), 'once');
});
T('without an invitation, after two minutes, after a no, for somebody else or with four there already: nobody gets in', async kind => {
  const G = await world(kind, 5), [A, B, C, D, E] = G.P; assert.equal(await B.code('crew', { do: 'join', who: A.mark }), 'gone'); await A.crew('ask', { who: B.mark }); assert.equal(await C.code('crew', { do: 'join', who: A.mark }), 'gone'); assert.deepEqual((await C.crew('look')).asks, []);
  G.now += ASK; assert.deepEqual((await B.crew('look')).asks, []); assert.equal(await B.code('crew', { do: 'join', who: A.mark }), 'gone'); await A.crew('ask', { who: B.mark }); await B.crew('no', { who: A.mark }); assert.equal(await B.code('crew', { do: 'join', who: A.mark }), 'gone'); assert.equal((await A.crew('look')).asked[0].no, true); assert.equal((await A.crew('ask', { who: B.mark })).again, true, 'and no second card at once');
  G.now += ASK; await G.join(A, B); await G.join(B, C); await A.crew('ask', { who: D.mark }); await C.crew('ask', { who: E.mark }); const l = await Promise.allSettled([D.crew('join', { who: A.mark }), E.crew('join', { who: C.mark })]); assert.deepEqual(l.map(q => q.status).sort(), ['fulfilled', 'rejected']); assert.equal(l.find(q => q.reason).reason.code, 'full'); assert.equal((await A.crew('look')).mates.length, MOST - 1);
  for (const who of [undefined, 7, 'x', A.id, A.mark, '0123456789ab']) assert.ok(['bad', 'gone'].includes(await A.code('crew', { do: 'ask', who }))); assert.equal(await A.code('crew', { do: 'add', who: E.mark }), 'bad'); assert.equal(await A.code('crew', { do: 'ask', who: (l[0].reason ? D : E).mark }), 'full');
});
T('who has "Play together" off gets no invitation, and hears once that somebody asked', async kind => {
  const G = await world(kind), [A, B] = G.P; await B.go('seen', { off: true }); const a = await A.crew('ask', { who: B.mark }); assert.equal(a.deaf, true); assert.equal(a.off, undefined);
  const b = await B.crew('look'); assert.deepEqual(b.asks, []); assert.equal(b.off, true); assert.equal(await B.code('crew', { do: 'join', who: A.mark }), 'gone'); assert.equal(await B.code('crew', { do: 'ask', who: A.mark }), 'not_now');
  assert.equal((await A.crew('ask', { who: B.mark })).again, true); await B.go('seen'); assert.equal((await A.crew('ask', { who: B.mark })).deaf, undefined, 'they switched it on: a new invitation at once'); assert.equal((await B.crew('look')).asks.length, 1); await B.crew('join', { who: A.mark }); assert.equal((await A.crew('look')).mates.length, 1);
});
T('the last but one leaves, or nobody plays for twelve hours: it is over, and a friend\'s step never counts as playing', async kind => {
  const G = await world(kind, 3), [A, B, C] = G.P; await G.join(A, B); await G.join(A, C); await C.crew('leave'); assert.equal((await A.crew('look')).mates.length, 1); await B.crew('leave'); await A.crew('look'); assert.equal(A.state.crew, null); assert.equal(B.state.crew, null);
  await G.join(A, B); await G.slept(B, IDLE * 2); await G.key(A); await A.snow('open', { at: AT.cage }); assert.equal((await A.crew('look')).mates.length, 1, 'one of them played'); assert.equal((await A.crew('look')).mates[0].on, false); await G.slept(A, IDLE + 1e5); G.now = kind === 'memory' ? G.now : Date.now(); await A.go('hello'); assert.equal(A.state.crew, null); await B.go('hello'); assert.equal(B.state.crew, null);
});

T('the whole snow quest by two, from the key to the palace: one does a step, both have it, and each gets a gift of their own, once', async kind => {
  const G = await world(kind), [A, B] = G.P; await G.join(A, B); await G.key(A); await G.key(B); const was = [(await G.save(A)).bag.crystals, (await G.save(B)).bag.crystals];
  await A.snow('open', { at: AT.cage }); assert.equal((await snowOf(G, B)).e, 1); const rid = 'same-crew-1', p1 = await B.snow('pal', { at: AT.hide, rid }), p2 = await B.snow('pal', { at: AT.hide, rid }); assert.equal(p1.snow.b, 1); assert.equal(p2.snow.b, 1); assert.equal((await snowOf(G, A)).b, 1); assert.deepEqual(await news(G, A), ['snow.cage', 'snow.pal']); assert.deepEqual(await news(G, B), ['snow.cage', 'snow.pal']);
  { const v = await A.crew('look'), u = await B.crew('look'); assert.deepEqual([v.walks, v.mates[0].walks, u.walks, u.mates[0].walks], [{ e: 2, b: 1 }, { e: 1, b: 2 }, { e: 1, b: 2 }, { e: 2, b: 1 }], 'she walks with who opened the cage, he with who woke him: both phones know the same'); }
  await A.snow('home', { who: 'e', at: AT.open }); await B.snow('home', { who: 'b', at: AT.open }); G.now += SOON; const r = 'same-crew-2', a = await A.snow('rise', { at: AT.open, rid: r }); await A.snow('rise', { at: AT.open, rid: r }); assert.deepEqual(a.got, FIRST);
  const [s, q] = [await snowOf(G, A), await snowOf(G, B)]; assert.deepEqual([q.base, q.until, q.n], [s.base, s.until, 1], 'the same palace, and the same moment for the film'); assert.equal((await B.snow('rise', { at: AT.open })).again, true);
  for (const [i, P] of G.P.entries()) { const p = await G.save(P); assert.equal(p.bag.crystals, was[i] + FIRST.crystals); assert.equal(p.bag.lanterns.sky, 1); assert.equal(p.tales.ice, 5); } const n = (await G.save(B)).crew.news.at(-1); assert.deepEqual([n.by, n.got, n.page, n.first], [A.mark, FIRST, 'ice', true]); assert.equal((await G.save(A)).crew.news.at(-1).got, undefined);
  await B.crew('leave'); await G.join(A, B); await B.snow('rise', { at: AT.open }); assert.equal((await G.save(B)).bag.crystals, was[1] + FIRST.crystals, 'leaving and joining gives nothing'); assert.equal((await B.crew('look')).behind, null);
  G.now += DAY; await G.key(A); await G.key(B); await A.crew('look'); assert.equal(A.state.crew, null, 'a night without anybody'); await G.join(A, B); if (kind === 'postgres') for (const P of G.P) await G.slept(P, -DAY); await A.snow('open', { at: AT.cage }); assert.equal((await snowOf(G, B)).e, 1, 'a new round, the day after');
});
T('what a friend writes is exactly what the quest itself writes', async kind => {
  const G = await world(kind), [A, B] = G.P; await G.join(A, B); await G.key(A); await G.key(B); const same = async w => { const pick = ({ t0, ea, ba, d0, ...s }) => s; const a = (await G.save(A)).tales, b = (await G.save(B)).tales; for (const k of ['snow', 'rose']) assert.deepEqual(pick(b[k] ?? {}), pick(a[k] ?? {}), w); };
  for (const [d, more] of [['open', { at: AT.cage }], ['pal', { at: AT.hide }], ['home', { who: 'e', at: AT.open }], ['back', { who: 'b' }]]) { await A.snow(d, more); await same(d); } G.now += SOON; await A.snow('rise', { at: AT.open }); await same('rise');
  for (const P of G.P) await G.edit(P, p => { p.tales.thorn = 3; }); await A.rose('lift', { at: RAT.sleep }); await same('lift'); await G.edit(A, p => fell(p.tales, 't_rose1.0')); await G.edit(B, p => fell(p.tales, 't_rose1.0')); await A.rose('bed', { at: RAT.bed }); await same('bed');
  for (let i = 0; i < 5; i++) { await G.P[i % 2].rose('light', { i, at: FLAMES[i] }); await same('candle ' + i); } G.now += CLIMB; await B.rose('climbed'); await same('climbed'); for (const P of G.P) await G.edit(P, p => { p.tales.rose.s = 5; }); const had = (await G.save(B)).bag.crystals; await A.rose('wake', {}); await same('wake'); assert.equal((await G.save(B)).bag.crystals, Math.min(99, had + RFIRST.crystals));
});
T('a hidden princess: the same one way, step by step, and the page for both', async kind => {
  const G = await world(kind), [A, B] = G.P, id = 'apple', row = TALE[id]; await G.join(A, B); for (const P of G.P) await G.edit(P, p => { p.tales = { [id]: 1 }; }); await G.edit(A, p => { for (let i = 0; i < 3; i++) fell(p.tales, `t_${id}1.${i}`); }); await G.edit(B, p => { p.tales[id + '.f1'] = 7; }); const h = HOMES['t_apple1'];
  await A.go('tale', { id, step: 1, at: [h.x, h.z], answer: null }); assert.equal((await G.save(B)).tales[id], 2); assert.equal((await B.crew('look')).mates[0].story.q, id); await G.edit(A, p => { p.tales[id] = 3; }); assert.deepEqual((await B.crew('look')).behind, { q: id, who: A.mark });
  const S = storyOf(id), p = { [id]: 3 }; assert.deepEqual(S.set(p, 0, '3'), { page: id }); assert.equal(p[id], 4); assert.equal(row.steps.length, 4);
});

T('somebody further on loses nothing, somebody behind is asked once: yes brings them there without gifts, no leaves their own story alone', async kind => {
  const G = await world(kind, 3), [A, B, C] = G.P; await G.join(A, B); await G.join(A, C); await B.crew('leave'); await C.crew('leave'); await G.key(A); await A.snow('open', { at: AT.cage }); await A.snow('pal', { at: AT.hide }); await G.join(A, B); await G.join(A, C); const bag = copy((await G.save(B)).bag);
  const b = await B.crew('look'); assert.deepEqual(b.behind, { q: 'snow', who: A.mark }); assert.equal((await A.crew('look')).behind, null); const y = await B.crew('catch', { story: 'snow', yes: true }); assert.equal(y.caught, 'snow'); assert.equal(y.behind, null); assert.deepEqual(marksOf((await G.save(B)).tales, G.now).snow, ['key', 'cage', 'pal']); assert.deepEqual((await G.save(B)).bag, bag, 'no gifts');
  await C.crew('catch', { story: 'snow', yes: false }); assert.equal((await C.crew('look')).behind, null, 'asked once'); await A.snow('home', { who: 'e', at: AT.open }); assert.equal((await snowOf(G, B)).e, 2); assert.equal((await snowOf(G, C)).e | 0, 0, 'their own story'); assert.deepEqual(await news(G, C), ['snow.home_e'], 'but they hear it');
  await G.edit(C, p => { p.tales.snow = { n: 4, e: 2, b: 2, t0: 1, base: G.now - 5, until: G.now + DAY }; }); const done = await snowOf(G, C); await A.snow('home', { who: 'b', at: AT.open }); G.now += SOON; await A.snow('rise', { at: AT.open }); assert.deepEqual(await snowOf(G, C), done, 'a finished story stays exactly as it is'); assert.equal((await snowOf(G, B)).n, 1);
  assert.equal(await A.code('crew', { do: 'catch', story: 'nothing', yes: true }), 'bad'); assert.equal(await A.code('crew', { do: 'catch', story: 'constructor', yes: true }), 'bad');
});
T('catching up with Elowen also finds her first, without the feast of that small tale, and never goes back', async kind => {
  const G = await world(kind), [A, B] = G.P; await G.edit(A, p => { p.tales = { thorn: 3, rose: { s: 2, c: 5 } }; }); await G.edit(B, p => { p.meals = ['first']; p.tales = { snow: { e: 1, el: 300 } }; }); await G.join(A, B); const bag = copy((await G.save(B)).bag); assert.deepEqual((await B.crew('look')).behind, { q: 'rose', who: A.mark }); await B.crew('catch', { story: 'rose', yes: true });
  const p = await G.save(B); assert.deepEqual([p.tales.thorn, p.tales.rose.s, p.tales.rose.c, p.tales.snow.e, p.tales.snow.el], [3, 2, 5, 1, 300]); assert.deepEqual(p.bag, bag); assert.deepEqual((await A.crew('look')).behind, { q: 'snow', who: B.mark });
  await A.rose('light', { i: 1, at: FLAMES[1] }); assert.equal((await G.save(B)).tales.rose.c, 7);
});
T('both act at the same moment, two and four of them, again and again: nobody blocks anybody, and nothing is done twice', async kind => {
  const G = await world(kind, 4), [A, B, C, D] = G.P; await G.join(A, B); await G.join(B, C); await G.join(C, D); for (const P of G.P) { await G.edit(P, p => { p.tales = { thorn: 3, rose: { s: 2 } }; }); } const t = Date.now();
  const l = await Promise.allSettled(G.P.flatMap((P, i) => [P.rose('light', { i, at: FLAMES[i] }), P.rose('light', { i: 4, at: FLAMES[4] }), P.crew('look'), P.go('hello')])); assert.deepEqual(l.filter(q => q.reason).map(q => q.reason.message), []); assert.ok(Date.now() - t < 4000);
  for (const P of G.P) { const s = (await G.save(P)).tales.rose; assert.equal(s.c, 31); assert.equal(s.s, 3); } const n = await news(G, A); assert.equal(n.filter(k => k === 'rose.candle4').length, 1);
  for (const P of G.P) await G.edit(P, p => { p.tales.rose.s = 5; p.bag.crystals = 0; }); await Promise.all(G.P.map(P => P.rose('wake'))); for (const P of G.P) { const p = await G.save(P); assert.equal(p.tales.rose.n, 1); assert.equal(p.bag.crystals, RFIRST.crystals); }
  await Promise.allSettled(G.P.map(P => P.crew('leave'))); for (const P of G.P) { await P.crew('look'); assert.equal(P.state.crew, null); } await Promise.allSettled([G.join(A, B), G.join(B, A), G.join(C, D), G.join(D, A)]); const ids = (await Promise.all(G.P.map(P => G.save(P)))).map(p => p.crew?.id ?? null); for (const id of ids) if (id) assert.ok(ids.filter(o => o === id).length > 1, 'never alone in a party');
});
T('a win from the giant helps the friends to the key, also by somebody whose own story is over', async kind => {
  const { share } = await import('../../web/sky/echo/rules/crew.js'), now = Date.now(), saved = [], mk = (tales, mark) => ({ mark, rev: 1, bag: { lanterns: {} }, tales, crew: { id: 'c', news: [] } }); const me = mk({ snow: { n: 2, until: now + 1e6 } }, MARKS[0]), two = mk({}, MARKS[1]), far = mk({ snow: { e: 1, n: 1 } }, MARKS[2]);
  const x = { p: me, now, fell: ['ashyoke'], had: marksOf(me.tales, now), mates: [two, far].map(p => ({ ref: p.mark, p })), part() {}, t: { saveMate: async id => saved.push(id) } }; await share(x); assert.equal(two.tales.snow.key, 1); assert.equal(far.tales.snow.key | 0, 0); assert.deepEqual(two.crew.news.map(n => n.m), ['key']); assert.equal(saved.length, 2); assert.equal(me.tales.snow.key, undefined);
  x.fell = ['nian']; await share(x); assert.equal(two.crew.news.length, 1);
});
// ---- the review of the lead
const nap = ms => new Promise(r => setTimeout(r, ms)), WINS = { version: 'v', open: async (h, open) => ({ result: 'win', casts: [], reactions: [], fallen: open.animals.map(a => a.id), tick: 60 }) }; // a service that believes the phone: here only who is paid counts
async function fighters(kind, tales) {
  const G = await world(kind), core = createCore(G.db, undefined, async () => WINS); for (const P of G.P) { P.fight = async (action, args) => { G.now += 300; const a = await core.run({ staff: P.id, mark: P.mark, action, args, now: G.now, roll: () => .4 }); P.state = applyAnswer(P.state, a); return a; };
    P.ticket = (land, ids, spent = []) => P.fight('hunt', { ready: true, land, version: 'v', map: 1, ids, spent }).then(a => a.hunt); P.wins = (hunt, ids) => { G.now += 5000; return P.fight('huntEnd', { hunt, tape: 'AAAA', open: { at: G.now - 2000, animals: ids.map(id => ({ id })) } }); }; await P.fight('hero', { enter: true }); await G.edit(P, p => { p.tales = copy(tales); }); }
  await G.join(...G.P); return G;
}
T('two fight the same foes of a hidden princess: whoever is second is paid for the own win too, and nobody twice', async kind => {
  const G = await fighters(kind, { apple: 1 }), [A, B] = G.P, ids = [0, 1, 2].map(i => 't_apple1.' + i), a = await A.ticket('bellwater', ids), b = await B.ticket('bellwater', ids), b2 = await B.ticket('bellwater', ids, [b]); assert.notEqual(b, b2);
  assert.equal((await A.wins(a, ids.slice(0, 1))).fallen.length, 1); assert.equal((await G.save(B)).tales['apple.f1'], 1, 'it counts for both'); const xp = h => h.level * 1e6 + h.xp, had = xp((await G.save(B)).hero);
  const out = await B.wins(b, ids); assert.deepEqual(out.fallen.map(q => q.id).sort(), ids); assert.ok(out.heroXP > 0); assert.ok(xp((await G.save(B)).hero) > had); assert.equal((await G.save(B)).tales['apple.f1'], 7); assert.equal((await G.save(A)).tales['apple.f1'], 7);
  await assert.rejects(B.wins(b2, ids), code('gone'), 'their own win is paid once'); await assert.rejects(B.wins(b2, ids.slice(0, 1)), code('gone')); assert.equal((await B.wins(b, ids)).again, true); await assert.rejects(A.ticket('bellwater', ids), code('gone'));
});
T('the night creature of Elowen, fought by two at once: both are paid, each once', async kind => {
  const G = await fighters(kind, { thorn: 3, rose: { s: 1 } }), [A, B] = G.P, ids = ['t_rose1.0'], a = await A.ticket('haunt', ids), b = await B.ticket('haunt', ids), b2 = await B.ticket('haunt', ids, [b]); await A.wins(a, ids); assert.equal((await G.save(B)).tales.rose.m, 1);
  const out = await B.wins(b, ids); assert.ok(out.won && out.heroXP > 0); await assert.rejects(B.wins(b2, ids), code('gone')); assert.equal((await G.save(B)).tales.rose.m, 1);
});
// B says yes while A's page is between looking who belongs to A and holding A's own row. In memory: B is still busy. On Postgres: A is slow with the lock
async function meanwhile(G, A, B, rid, asks) {
  const yes = { staff: B.id, mark: B.mark, action: 'crew', args: { do: 'join', who: A.mark, rid }, now: G.now += 300 };
  if (G.kind === 'memory') { const slow = createCore({ tx: (id, fn, near) => G.db.tx(id, async t => { const r = await fn(t); await nap(60); return r; }, near) }), join = slow.run(yes); await nap(20); const [, a] = await Promise.all([join, asks()]); return a; }
  const begin = sql.begin; let slow = 1; sql.begin = f => begin.call(sql, q => f(new Proxy(q, { apply: (to, me, l) => (slow && String(l[0]?.join?.('')).includes('for update') ? (slow = 0, nap(250).then(() => to(...l))) : to(...l)) }))); // only the first lock
  try { const a = asks(); await nap(80); assert.equal(slow, 0, 'it waits before the lock'); await createCore(G.db).run(yes); return await a; } finally { sql.begin = begin; }
}
T('somebody takes your invitation at the very moment your page asks something: the party stays', async kind => {
  const ASKS = { look: P => P.crew('look', { land: 'isles' }), hello: P => P.go('hello'), snow: P => P.snow('pal', { at: AT.hide }) };
  for (const k in ASKS) {
    const G = await world(kind), [A, B] = G.P; await A.crew('ask', { who: B.mark }); const a = await meanwhile(G, A, B, 'join-' + k, () => ASKS[k](A));
    assert.ok((await G.save(A)).crew, k); assert.equal((await G.save(A)).crew.id, (await G.save(B)).crew?.id, k); assert.equal(a.mates.length, 1, k); if (k === 'snow') assert.equal((await snowOf(G, B)).b, 1, 'and it counts for both');
  }
});
T('the same for the end of a fight that moves a story; any other fight still asks nobody', async kind => {
  const G = await fighters(kind, { apple: 1 }), [A, B] = G.P, id = 't_apple1.0', a = await A.ticket('bellwater', [id]); await A.crew('leave'); await A.crew('ask', { who: B.mark }); await meanwhile(G, A, B, 'join-fight', () => A.wins(a, [id]));
  assert.equal((await G.save(B)).tales['apple.f1'], 1); await G.edit(A, p => { p.near = []; p.hunts = []; p.hunt = null; }); assert.equal(await G.db.tx(A.id, async t => t.near, { fights: true }), null);
});
T('what a friend did comes along with an answer that the phone keeps, also when one got lost', async kind => {
  const G = await fighters(kind, { apple: 1 }), [A, B] = G.P, id = 't_apple1.0', hunt = await B.ticket('bellwater', [id]); await G.key(A); await G.key(B); await A.snow('open', { at: AT.cage });
  const part = await B.fight('huntEnd', { hunt, part: 0, more: true, tape: 'A'.repeat(HUNT_PART) }); assert.equal(part.received, 1); await B.ticket('bellwater', ['t_apple1.1']); const kept = await B.go('feed', { id: B.state.creatures[0].id, n: 1 }); assert.equal(kept.tales?.snow.e, 1, 'the first part of a recording and a ticket are thrown away (store.js)');
  await A.snow('pal', { at: AT.hide }); const args = { land: 'isles', rid: 'lost-look' }; await B.crew('look', args); const again = await B.crew('look', args); assert.equal(again.tales?.snow.b, 1, 'the first answer never arrived'); assert.ok(again.bag); assert.ok(JSON.stringify(again).length < 6000, 'small: ' + JSON.stringify(again).length);
});
T('a friend who asked them to walk along once more still gets the palace', async kind => {
  const G = await world(kind), [A, B] = G.P; await G.join(A, B); await G.key(A); await G.key(B); await A.snow('open', { at: AT.cage }); await A.snow('pal', { at: AT.hide }); for (const who of ['e', 'b']) await A.snow('home', { who, at: AT.open }); await B.snow('walk', { who: 'b' }); assert.equal((await snowOf(G, B)).b, 1); assert.equal((await snowOf(G, A)).b, 2, 'never backwards');
  const had = (await G.save(B)).bag.crystals; G.now += SOON; await A.snow('rise', { at: AT.open }); const b = await snowOf(G, B); assert.deepEqual([b.n, b.e, b.b], [1, 2, 2]); assert.ok(b.until > G.now); assert.equal((await G.save(B)).bag.crystals, had + FIRST.crystals);
});
T('who caught up does not wait again for what the friend waited for already', async kind => {
  const G = await world(kind), [A, B] = G.P; await G.key(A); await A.snow('open', { at: AT.cage }); await A.snow('pal', { at: AT.hide }); for (const who of ['e', 'b']) await A.snow('home', { who, at: AT.open }); G.now += SOON; await G.join(A, B); await B.crew('catch', { story: 'snow', yes: true }); assert.equal(await B.code('snow', { do: 'rise', at: AT.open }), null); assert.equal((await snowOf(G, A)).n, 1);
  const H = await world(kind), [C, D] = H.P, now = H.now; await H.edit(C, p => { p.tales = { thorn: 3, rose: { s: 3, c: 31, t0: now - 2 * CLIMB, d0: now - CLIMB } }; }); await H.join(C, D); await D.crew('catch', { story: 'rose', yes: true }); assert.equal(await D.code('rose', { do: 'climbed' }), null);
});
// ---- the review of release 81
T('a friend who is not playing keeps the last step of a story that stands for one day: they finish it alone, with their own gift', async kind => {
  const AWAY = 10 * 60_000, home = { e: 2, b: 2, t0: 1, base: 0 };
  { const G = await world(kind), [A, B] = G.P; await G.join(A, B); for (const P of G.P) await G.edit(P, p => { p.tales = { snow: { ...home, t0: G.now - SOON } }; }); const had = (await G.save(B)).bag.crystals; await G.slept(B, AWAY);
    assert.deepEqual((await A.snow('rise', { at: AT.open })).got, FIRST); let p = await G.save(B); assert.equal(p.bag.crystals, had); assert.deepEqual([p.tales.snow.e, p.tales.snow.b, p.tales.snow.until | 0, p.tales.snow.n | 0], [2, 2, 0, 0]); assert.equal(p.crew.news.at(-1).m, 'rise'); assert.equal(p.crew.news.at(-1).mine, undefined, 'they hear that the friend did it, and have no film to see');
    const look = await A.crew('look'); assert.deepEqual(look.mates[0].story, { q: 'snow', m: 'rise' }); G.now += DAY + 1000; if (kind === 'postgres') for (const P of G.P) await G.slept(P, -DAY); // the palace of the friend has melted
    await A.crew('leave'); assert.equal((await B.crew('look')).behind, null); assert.equal(B.state.crew, null); assert.deepEqual((await B.snow('rise', { at: AT.open })).got, FIRST); p = await G.save(B); assert.equal(p.bag.crystals, had + FIRST.crystals); assert.ok(p.tales.snow.until > G.now, 'a whole day of their own'); }
});
T('the same for Elowen: a friend who is not playing wakes her alone; every other step still reaches them', async kind => {
  const AWAY = 10 * 60_000;
  { const G = await world(kind), [A, B] = G.P; await G.join(A, B); for (const P of G.P) await G.edit(P, p => { p.tales = { thorn: 3, rose: { s: 5, c: 31, t0: G.now - 2 * CLIMB, d0: G.now - CLIMB } }; }); const had = (await G.save(B)).bag.crystals; await G.slept(B, AWAY);
    assert.deepEqual((await A.rose('wake', { at: RAT.bed })).got, RFIRST); let p = await G.save(B); assert.deepEqual([p.bag.crystals, p.tales.rose.s, p.tales.rose.until | 0], [had, 5, 0]);
    G.now += 60_000; assert.equal((await B.crew('look')).behind, null, 'nobody asks them to catch up with what is over'); assert.deepEqual((await B.rose('wake', { at: RAT.bed })).got, RFIRST); p = await G.save(B); assert.equal(p.bag.crystals, had + RFIRST.crystals); assert.ok(p.tales.rose.until > G.now); }
  { const G = await world(kind), [A, B] = G.P; await G.join(A, B); for (const P of G.P) await G.edit(P, p => { p.tales = { snow: { e: 1, b: 1, el: 300, bl: 300, ea: G.now, ba: G.now, t0: G.now - SOON } }; }); await G.slept(B, AWAY); await A.snow('home', { who: 'e', at: AT.open }); assert.equal((await snowOf(G, B)).e, 2, 'every other step still reaches them'); }
});
T('the branches of the snow quest go on beside each other: a snowman you do not have keeps nothing from you', async kind => {
  const G = await world(kind), [A, B] = G.P; await G.edit(A, p => { p.tales = { snow: { key: 1, b: 1, bl: 300, ba: G.now, t0: G.now } }; }); await G.edit(B, p => { p.tales = { snow: { key: 1 } }; }); await G.join(A, B); await A.snow('open', { at: AT.cage }); assert.equal((await snowOf(G, B)).e, 1); assert.equal((await snowOf(G, B)).b | 0, 0);
  const { share } = await import('../../web/sky/echo/rules/crew.js'), now = Date.now(), mk = (tales, mark) => ({ mark, rev: 1, bag: { lanterns: {} }, tales, crew: { id: 'c', news: [] } }), me = mk({ snow: { b: 1, bl: 300, ba: now } }, MARKS[0]), two = mk({}, MARKS[1]), had = marksOf(me.tales, now); me.tales.snow.key = 1;
  await share({ p: me, now, fell: ['ashyoke'], had, mates: [{ ref: 'b', p: two, seen: now }], part() {}, t: { saveMate: async () => {} } }); assert.equal(two.tales.snow.key, 1, 'the key of the giant, also from a winner who had the snowman already');
});
test('every story is described whole: in order each mark can be set, is then true, and the last one ends it', () => {
  for (const q of STORIES) { const now = 1.9e12, T = q.id === 'rose' ? { thorn: 3 } : {}; for (const m of q.marks) { assert.ok(q.can(T, now, m), q.id + ' ' + m); assert.ok(!q.has(T, now)(m)); q.set(T, now, m); assert.ok(q.has(T, now)(m), q.id + ' ' + m); assert.ok(!q.can(T, now, m)); } assert.ok(q.marks.every(q.has(T, now)), q.id); }
  assert.deepEqual(STORIES.map(q => q.id), ['snow', 'rose', 'apple', 'sea', 'soldier', 'frog', 'thorn', 'reader', 'carpet', 'archer']);
});
test('through the real front door: the marks are those of the room, and without the secret there is no party', { skip: !real }, async () => {
  await world('postgres'); const quiet = () => {}, E = makeEcho({ sql, secret: 'only for this test', realtime: null }), room = await E({ token: 't1', action: 'together' }); for (const t of ['t0', 't1']) { await E({ token: t, action: 'hello' }); await E({ token: t, action: 'seen' }); }
  const a = await E({ token: 't0', action: 'crew', args: { do: 'ask', who: room.who } }); assert.equal(a.asked[0].who, room.who); const b = await E({ token: 't1', action: 'crew', args: { do: 'join', who: a.me } }); assert.equal(b.mates[0].name, 'An'); quiet(); const N = makeEcho({ sql, realtime: null }); await sql`update public.echo_players set data = data - 'mark'`; await assert.rejects(N({ token: 't0', action: 'crew', args: { do: 'look' } }), code('not_now'));
});
