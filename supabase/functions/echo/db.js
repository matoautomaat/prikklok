// ECHO ISLES: the db for the rules (rules/core.js) on Postgres; web/sky/echo/rules/memory.js is the same thing in
// memory. The tables are in supabase/echo.sql, echo2.sql and echo3.sql. Everything one call does is one transaction, and the row of the
// player is locked first: two calls of one person never run through each other.
//   const db = makeDb(sql)         sql: postgres.js
export const BOARDS = 'public.echo_boards'; // the stone tables of the colleagues; the only place that names them (guests will have a table of their own, never this one)
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const when = ms => (ms == null ? null : new Date(ms)), ms = d => (d == null ? null : new Date(d).getTime());
const first = name => String(name ?? '').trim().split(/\s+/)[0] || '?'; // colleagues see a first name, nothing else

function creature(r) { // a row -> the creature the rules know
  return { id: r.id, species: r.species, stage: r.stage, level: r.level, xp: r.xp, temper: r.temper, hue: r.hue, hearts: r.hearts, at: ms(r.met_at), ...r.data };
}
const duelOf = r => ({ id: r.id, staff: r.staff_id, kind: r.kind, vs: r.vs, seed: Number(r.seed), a: r.a, b: r.b, at: ms(r.at), won: r.won, done: ms(r.done_at) });
const fightOf = r => ({ id: r.id, staff: r.staff_id, kind: r.kind, vs: r.vs, seed: Number(r.seed), ...r.data, at: ms(r.at), result: r.result, done: ms(r.done_at) });

// THE PARTY (rules/crew.js): who has to be locked with this player: the members of the same party, and the one with this mark (`who`) with the members of theirs
const members = async (q, staff, who) => (await q`
  with crews as (select distinct p.data->'crew'->>'id' as id from public.echo_players p where p.staff_id = ${staff} or p.data->>'mark' = ${who})
  select p.staff_id as id from public.echo_players p join public.staff s on s.id = p.staff_id and s.active and not s.view_only
   where p.data->>'mark' = ${who} or p.data->'crew'->>'id' in (select id from crews where id is not null)`).map(r => r.id);
const MOVES = /ashyoke|uninvited|"t_/; // a fight that moves a story, as in the question below
const AGAIN = Symbol('somebody joined in between');

export function makeDb(sql) {
  return {
    // near: null, only the own row; { who, fights }: everybody of the party too, and who has the mark `who`. All of them in ONE question, in the order of their ids: whoever acts, waits in the same
    // order, so two members never hold what the other needs. Who joined between looking and locking is missing: then from the beginning. fights: only when a fight that moves a story is open
    async tx(staff, fn, near = null) { for (let n = 0; ; n++) try { return await this.once(staff, fn, near); } catch (e) { if (e !== AGAIN || n > 5) throw e === AGAIN ? Object.assign(Error('busy'), { code: '40001' }) : e; } },
    once: (staff, fn, near) => sql.begin(async q => {
      await q`select set_config('statement_timeout', '8000', true), set_config('lock_timeout', '5000', true)`;
      await q`insert into public.echo_players (staff_id) values (${staff}) on conflict (staff_id) do nothing`;
      const wide = near && (near.who || (await q`select 1 from public.echo_players p where p.staff_id = ${staff} and jsonb_typeof(p.data->'crew') = 'object'
        and (${!near.fights} or concat(p.data->'hunt', p.data->'hunts', p.data->'near') ~ 'ashyoke|uninvited|"t_')`).length > 0);
      const ids = wide ? [...new Set([staff, ...await members(q, staff, near.who ?? null)])] : [staff], rows = await q`select staff_id as id, data, (extract(epoch from updated_at) * 1000)::float8 as at from public.echo_players where staff_id = any (string_to_array(${ids.join(',')}, ',')::uuid[]) order by staff_id for update`, me = rows.find(r => r.id === staff);
      if (near && !wide && me?.data?.crew && (!near.fights || MOVES.test(JSON.stringify([me.data.hunt, me.data.hunts, me.data.near])))) throw AGAIN; // somebody took your invitation while we waited for your own row: with nobody locked beside you the party would seem empty
      if (wide && (await members(q, staff, near.who ?? null)).some(id => !ids.includes(id))) throw AGAIN;
      const names = wide ? new Map((await q`select id, name from public.staff where id = any (string_to_array(${ids.join(',')}, ',')::uuid[])`).map(r => [r.id, first(r.name)])) : null;
      // the teams of colleagues who said yes, in their own order; only somebody who still works here
      const teams = async (id, not, n) => (await q`
        select p.staff_id as id, s.name, t.team
          from public.echo_players p
          join public.staff s on s.id = p.staff_id and s.active and not s.view_only
          cross join lateral (
            select jsonb_agg(jsonb_build_object('species', c.species, 'stage', c.stage, 'level', c.level, 'temper', c.temper, 'hue', c.hue) order by array_position(p.fight, c.id)) as team
              from public.echo_creatures c where c.id = any (p.fight) and c.staff_id = p.staff_id and c.left_at is null) t
         where p.share and p.staff_id is distinct from ${not}::uuid and (${id}::uuid is null or p.staff_id = ${id}::uuid) and jsonb_array_length(t.team) = 3
         order by md5(p.staff_id::text || ${staff}::text) limit ${n}`).map(r => ({ id: r.id, name: first(r.name), team: r.team }));
      return fn({
        // THE PARTY: who is locked with you (null: this call locked nobody), and when you last played. A friend's step never counts as playing: updated_at stays
        was: me?.at ?? null, near: !near || near.fights && !wide ? null : rows.filter(r => r.id !== staff && r.data?.at !== undefined).map(r => ({ ref: r.id, name: names?.get(r.id) ?? '?', seen: r.at, p: r.data })),
        saveMate: async (id, p) => { if (!rows.some(r => r.id === id)) throw Error('not locked'); await q`update public.echo_players set rev = ${p.rev}, data = ${q.json(p)} where staff_id = ${id}`; },
        crew: async id => (await q`
          select p.data->>'mark' as mark, s.name, (extract(epoch from p.updated_at) * 1000)::float8 as at, p.data->'crew'->>'land' as land, p.data->'crew'->'with' as walks, p.data->'tales' as tales from public.echo_players p join public.staff s on s.id = p.staff_id and s.active and not s.view_only
           where p.staff_id <> ${staff} and p.data->'crew'->>'id' = ${id} order by s.name, p.staff_id`).map(r => ({ mark: r.mark, name: first(r.name), seen: r.at, land: r.land, with: r.walks ?? {}, tales: r.tales })),
        asks: async (mark, now) => (await q`
          select p.data->>'mark' as mark, s.name, a.w, p.data->'crew'->>'id' as id from public.echo_players p join public.staff s on s.id = p.staff_id and s.active and not s.view_only
            cross join lateral jsonb_array_elements(case when jsonb_typeof(p.data->'asks') = 'array' then p.data->'asks' else '[]'::jsonb end) as a(w)
           where p.staff_id <> ${staff} and p.data ? 'asks' and a.w->>'to' = ${mark} and (a.w->>'until')::float8 > ${now} and a.w->'no' is null limit 10`).map(r => ({ mark: r.mark, name: first(r.name), until: r.w.until, off: !!r.w.off, id: r.id })),
        player: async () => me?.data ?? null,
        savePlayer: async p => { await q`
          update public.echo_players set rev = ${p.rev}, share = ${p.share}, fight = string_to_array(${p.team.fight.join(',')}, ',')::uuid[], data = ${q.json(p)}, updated_at = now()
           where staff_id = ${staff}`; },
        creatures: async () => (await q`select * from public.echo_creatures where staff_id = ${staff} and left_at is null order by met_at, id`).map(creature),
        newId: async () => crypto.randomUUID(),
        saveCreature: async c => {
          const { id, species, stage, level, xp, temper, hue, hearts = 0, at, ...rest } = c;
          await q`
            insert into public.echo_creatures (id, staff_id, species, stage, level, xp, temper, hue, hearts, data, met_at)
            values (${id}, ${staff}, ${species}, ${stage}, ${level}, ${xp}, ${temper}, ${hue}, ${hearts}, ${q.json(rest)}, ${when(at)})
            on conflict (id) do update set stage = excluded.stage, level = excluded.level, xp = excluded.xp, hearts = excluded.hearts, hue = excluded.hue, data = excluded.data
             where echo_creatures.staff_id = excluded.staff_id`;
        },
        removeCreature: async id => { await q`update public.echo_creatures set left_at = now() where id = ${id} and staff_id = ${staff}`; },
        addDuel: async d => {
          const id = crypto.randomUUID();
          await q`insert into public.echo_duels (id, staff_id, kind, vs, seed, a, b, at) values (${id}, ${staff}, ${d.kind}, ${d.vs}, ${d.seed}, ${q.json(d.a)}, ${q.json(d.b)}, ${when(d.at)})`;
          return id;
        },
        duel: async id => { const [r] = UUID.test(id) ? await q`select * from public.echo_duels where id = ${id} and staff_id = ${staff}` : []; return r ? duelOf(r) : null; },
        endDuel: async (id, won, now) => { await q`update public.echo_duels set won = ${won}, done_at = ${when(now)} where id = ${id} and staff_id = ${staff} and won is null`; },
        addFight: async ({ kind, vs, seed, at, ...data }) => {
          const id = crypto.randomUUID();
          await q`insert into public.echo_fights (id, staff_id, kind, vs, seed, data, at) values (${id}, ${staff}, ${kind}, ${vs}, ${seed}, ${q.json(data)}, ${when(at)})`;
          return id;
        },
        fight: async id => { const [r] = UUID.test(id) ? await q`select * from public.echo_fights where id = ${id} and staff_id = ${staff}` : []; return r ? fightOf(r) : null; },
        endFight: async (id, result, now) => { await q`update public.echo_fights set result = ${q.json(result)}, done_at = ${when(now)} where id = ${id} and staff_id = ${staff} and result is null`; },
        rivals: async (not, n) => teams(null, not, n),
        rival: async id => (UUID.test(id) ? (await teams(id, null, 1))[0] ?? null : null),
        // HOUSE: who has a house on an island of his own, and still works here: a first name and nothing else. house: only what stands in it
        houses: async (not, n) => (await q`
          select p.staff_id as id, s.name from public.echo_players p join public.staff s on s.id = p.staff_id and s.active and not s.view_only
           where p.staff_id <> ${not} and jsonb_typeof(p.data->'house') = 'object' order by p.updated_at desc limit ${n}`).map(r => ({ id: r.id, name: first(r.name) })),
        house: async id => { const [r] = UUID.test(id) ? await q`
          select p.staff_id as id, s.name, p.data->'house' as house from public.echo_players p join public.staff s on s.id = p.staff_id and s.active and not s.view_only
           where p.staff_id = ${id} and jsonb_typeof(p.data->'house') = 'object'` : []; return r ? { id: r.id, name: first(r.name), house: r.house } : null; },
        // LAST SEEN: when the game of who plays together was last saved: a first name and that time, nothing else, and only who has it on (rules/core.js: seen)
        seen: async (not, n) => (await q`
          select s.name, (extract(epoch from p.updated_at) * 1000)::float8 as at from public.echo_players p join public.staff s on s.id = p.staff_id and s.active and not s.view_only
           where p.staff_id <> ${not} and p.data->'together' = 'true'::jsonb order by p.updated_at desc limit ${n}`).map(r => ({ name: first(r.name), at: r.at })),
        // TOGETHER: the animals of these ids that somebody else holds a ticket for (rules/hunt.js, stillFought): only the animal, not who
        running: async ids => (await q`
          select a.w from public.echo_players p
            cross join lateral jsonb_array_elements(case when jsonb_typeof(p.data->'near') = 'array' then p.data->'near' else '[]'::jsonb end) as h(t)
            cross join lateral jsonb_array_elements(case when jsonb_typeof(h.t->'animals') = 'array' then h.t->'animals' else '[]'::jsonb end) as a(w)
           where p.staff_id <> ${staff} and p.updated_at > now() - interval '15 minutes' and h.t->'out' is null and h.t->'held' is null and a.w->>'id' = any (string_to_array(${ids.join(',')}, ',')) limit 20`).map(r => r.w),
        // TOGETHER: what is known of these tickets of somebody else (rules/shared.js): what fell in that fight, or whether it is still open. Only the fight, not who
        won: async tickets => (await q`
          with own as (select p.data from public.echo_players p where p.staff_id <> ${staff} and p.updated_at > now() - interval '3 days'), ids as (select string_to_array(${tickets.join(',')}, ',') as l)
          select f.w->>'id' as id, null as state, f.w as win from own cross join ids cross join lateral jsonb_array_elements(case when jsonb_typeof(own.data->'felled') = 'array' then own.data->'felled' else '[]'::jsonb end) as f(w) where f.w->>'id' = any (ids.l)
          union all
          select h.t->>'id', case when h.t->'out' is not null then 'done' when h.t->'held' is not null then 'held' else 'open' end, null::jsonb from own cross join ids cross join lateral jsonb_array_elements(
            (case when jsonb_typeof(own.data->'near') = 'array' then own.data->'near' else '[]'::jsonb end) || (case when jsonb_typeof(own.data->'hunts') = 'array' then own.data->'hunts' else '[]'::jsonb end) || (case when jsonb_typeof(own.data->'hunt') = 'object' then jsonb_build_array(own.data->'hunt') else '[]'::jsonb end)) as h(t) where h.t->>'id' = any (ids.l)
          union all
          select f.id::text, 'done', null::jsonb from public.echo_fights f where f.staff_id <> ${staff} and f.result is not null and f.id = any (string_to_array(${tickets.filter(id => UUID.test(id)).join(',')}, ',')::uuid[])
          limit 40`).map(r => ({ id: r.id, ...(r.state && { state: r.state }), ...(r.win && { win: r.win }) })),
        // BOARD GAMES (echo3.sql): a table with its game. The row is locked until this call is done: two moves never run through each other
        board: async id => { const [r] = await q`select data from ${q(BOARDS)} where id = ${id} for update`; return r?.data ?? null; },
        saveBoard: async (T, now) => { await q`insert into ${q(BOARDS)} (id, data, updated_at) values (${T.id}, ${q.json(T)}, ${when(now)}) on conflict (id) do update set data = excluded.data, updated_at = excluded.updated_at`; },
        sweepBoards: async before => { await q`delete from ${q(BOARDS)} where id in (select id from ${q(BOARDS)} where updated_at < ${when(before)} order by updated_at limit 50 for update skip locked)`; }, // tables nobody has touched for two days
        visits: async (id, since) => (await q`select count(*)::int as n from public.echo_duels where kind = 'rival' and vs = ${'r:' + id} and done_at > ${when(since)}`)[0].n,
      });
    }),
  };
}
