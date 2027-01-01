// ECHO ISLES: the db for the rules (rules/core.js) on Postgres; web/sky/echo/rules/memory.js is the same thing in
// memory. The tables are in supabase/echo.sql and echo2.sql. Everything one call does is one transaction, and the row of the
// player is locked first: two calls of one person never run through each other.
//   const db = makeDb(sql)         sql: postgres.js; the players are colleagues
//   makeDb(sql, { guests: true })  the players are guests (supabase/echo_guests.sql): the same questions, only ever to the tables of guests.
//                                  Every table name below comes from `T` and who still plays from `here`: neither set can see the other
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const when = ms => (ms == null ? null : new Date(ms)), ms = d => (d == null ? null : new Date(d).getTime());
const first = name => String(name ?? '').trim().split(/\s+/)[0] || '?'; // colleagues see a first name, nothing else

function creature(r) { // a row -> the creature the rules know
  return { id: r.id, species: r.species, stage: r.stage, level: r.level, xp: r.xp, temper: r.temper, hue: r.hue, hearts: r.hearts, at: ms(r.met_at), ...r.data };
}
const duelOf = r => ({ id: r.id, staff: r.staff_id, kind: r.kind, vs: r.vs, seed: Number(r.seed), a: r.a, b: r.b, at: ms(r.at), won: r.won, done: ms(r.done_at) });
const fightOf = r => ({ id: r.id, staff: r.staff_id, kind: r.kind, vs: r.vs, seed: Number(r.seed), ...r.data, at: ms(r.at), result: r.result, done: ms(r.done_at) });

// THE OWNER AND HIS GUESTS fight side by side, and their tickets are in two sets of tables. This is the one place that looks at the other set. It only reads, only
// tickets it is given by their whole id, and only tells the fight (id, state, what fell): never who, a name or anything else of the row.
//   over: { guests: true } (the owner asks: a guest who still plays)  or  { owner: id } (a guest asks: only the owner who invited him, never another colleague)
const TICKET = /^[a-z0-9][a-z0-9-]{1,59}$/i; // as rules/shared.js: no comma, they go as one list
export async function acrossTickets(q, over, tickets) {
  const l = tickets.filter(id => TICKET.test(id)).slice(0, 12); if (!l.length || !over?.guests && !UUID.test(over?.owner ?? '')) return [];
  if (over.guests && !(await q`select to_regclass('echo_guest.echo_players') is not null as is`)[0].is) return []; // the function may be live before the tables of guests are
  const own = over.guests ? q`select p.data from echo_guest.echo_players p join echo_guest.guests s on s.id = p.staff_id and s.active where p.updated_at > now() - interval '3 days'`
    : q`select p.data from public.echo_players p where p.staff_id = ${over.owner} and p.updated_at > now() - interval '3 days'`;
  const list = k => q`case when jsonb_typeof(own.data->${k}::text) = 'array' then own.data->${k}::text else '[]'::jsonb end`;
  return (await q`
    with own as (${own}), ids as (select string_to_array(${l.join(',')}, ',') as l)
    select f.w->>'id' as id, null as state, f.w as win from own cross join ids cross join lateral jsonb_array_elements(${list('felled')}) as f(w) where f.w->>'id' = any (ids.l)
    union all
    select h.t->>'id', case when h.t->'out' is not null then 'done' when h.t->'held' is not null then 'held' else 'open' end, null::jsonb from own cross join ids cross join lateral jsonb_array_elements(
      (${list('near')}) || (${list('hunts')}) || (case when jsonb_typeof(own.data->'hunt') = 'object' then jsonb_build_array(own.data->'hunt') else '[]'::jsonb end)) as h(t) where h.t->>'id' = any (ids.l)
    limit 40`).map(r => ({ id: r.id, ...(r.state && { state: r.state }), ...(r.win && { win: r.win }) }));
}

// over: (q, staff) -> what acrossTickets may look at for this player, or null (every other colleague). Only asked about a ticket that is not among his own kind
export function makeDb(sql, { guests = false, over = null } = {}) {
  const home = guests ? 'echo_guest' : 'public';
  return {
    tx: (staff, fn) => sql.begin(async q => {
      const T = { players: q(home + '.echo_players'), creatures: q(home + '.echo_creatures'), duels: q(home + '.echo_duels'), fights: q(home + '.echo_fights'), boards: q(home + '.echo_boards') /* the board games of echo3.sql: guests have tables of their own */ };
      const here = guests ? q`join echo_guest.guests s on s.id = p.staff_id and s.active` : q`join public.staff s on s.id = p.staff_id and s.active and not s.view_only`;
      await q`select set_config('statement_timeout', '8000', true), set_config('lock_timeout', '5000', true)`;
      await q`insert into ${T.players} (staff_id) values (${staff}) on conflict (staff_id) do nothing`;
      const [me] = await q`select data from ${T.players} where staff_id = ${staff} for update`;
      // the teams of colleagues who said yes, in their own order; only somebody who still works here
      const teams = async (id, not, n) => (await q`
        select p.staff_id as id, s.name, t.team
          from ${T.players} p
          ${here}
          cross join lateral (
            select jsonb_agg(jsonb_build_object('species', c.species, 'stage', c.stage, 'level', c.level, 'temper', c.temper, 'hue', c.hue) order by array_position(p.fight, c.id)) as team
              from ${T.creatures} c where c.id = any (p.fight) and c.staff_id = p.staff_id and c.left_at is null) t
         where p.share and p.staff_id is distinct from ${not}::uuid and (${id}::uuid is null or p.staff_id = ${id}::uuid) and jsonb_array_length(t.team) = 3
         order by md5(p.staff_id::text || ${staff}::text) limit ${n}`).map(r => ({ id: r.id, name: first(r.name), team: r.team }));
      const beyond = async (l, tickets) => { const rest = over ? tickets.filter(id => !l.some(r => r.id === id)) : []; return rest.length ? [...l, ...await acrossTickets(q, await over(q, staff), rest)] : l; };
      return fn({
        player: async () => me?.data ?? null,
        savePlayer: async p => { await q`
          update ${T.players} set rev = ${p.rev}, share = ${p.share}, fight = string_to_array(${p.team.fight.join(',')}, ',')::uuid[], data = ${q.json(p)}, updated_at = now()
           where staff_id = ${staff}`; },
        creatures: async () => (await q`select * from ${T.creatures} where staff_id = ${staff} and left_at is null order by met_at, id`).map(creature),
        newId: async () => crypto.randomUUID(),
        saveCreature: async c => {
          const { id, species, stage, level, xp, temper, hue, hearts = 0, at, ...rest } = c;
          await q`
            insert into ${T.creatures} (id, staff_id, species, stage, level, xp, temper, hue, hearts, data, met_at)
            values (${id}, ${staff}, ${species}, ${stage}, ${level}, ${xp}, ${temper}, ${hue}, ${hearts}, ${q.json(rest)}, ${when(at)})
            on conflict (id) do update set stage = excluded.stage, level = excluded.level, xp = excluded.xp, hearts = excluded.hearts, hue = excluded.hue, data = excluded.data
             where echo_creatures.staff_id = excluded.staff_id`;
        },
        removeCreature: async id => { await q`update ${T.creatures} set left_at = now() where id = ${id} and staff_id = ${staff}`; },
        addDuel: async d => {
          const id = crypto.randomUUID();
          await q`insert into ${T.duels} (id, staff_id, kind, vs, seed, a, b, at) values (${id}, ${staff}, ${d.kind}, ${d.vs}, ${d.seed}, ${q.json(d.a)}, ${q.json(d.b)}, ${when(d.at)})`;
          return id;
        },
        duel: async id => { const [r] = UUID.test(id) ? await q`select * from ${T.duels} where id = ${id} and staff_id = ${staff}` : []; return r ? duelOf(r) : null; },
        endDuel: async (id, won, now) => { await q`update ${T.duels} set won = ${won}, done_at = ${when(now)} where id = ${id} and staff_id = ${staff} and won is null`; },
        addFight: async ({ kind, vs, seed, at, ...data }) => {
          const id = crypto.randomUUID();
          await q`insert into ${T.fights} (id, staff_id, kind, vs, seed, data, at) values (${id}, ${staff}, ${kind}, ${vs}, ${seed}, ${q.json(data)}, ${when(at)})`;
          return id;
        },
        fight: async id => { const [r] = UUID.test(id) ? await q`select * from ${T.fights} where id = ${id} and staff_id = ${staff}` : []; return r ? fightOf(r) : null; },
        endFight: async (id, result, now) => { await q`update ${T.fights} set result = ${q.json(result)}, done_at = ${when(now)} where id = ${id} and staff_id = ${staff} and result is null`; },
        rivals: async (not, n) => teams(null, not, n),
        rival: async id => (UUID.test(id) ? (await teams(id, null, 1))[0] ?? null : null),
        // HOUSE: who has a house on an island of his own, and still works here: a first name and nothing else. house: only what stands in it
        houses: async (not, n) => (await q`
          select p.staff_id as id, s.name from ${T.players} p ${here}
           where p.staff_id <> ${not} and jsonb_typeof(p.data->'house') = 'object' order by p.updated_at desc limit ${n}`).map(r => ({ id: r.id, name: first(r.name) })),
        house: async id => { const [r] = UUID.test(id) ? await q`
          select p.staff_id as id, s.name, p.data->'house' as house from ${T.players} p ${here}
           where p.staff_id = ${id} and jsonb_typeof(p.data->'house') = 'object'` : []; return r ? { id: r.id, name: first(r.name), house: r.house } : null; },
        // LAST SEEN: when the game of who plays together was last saved: a first name and that time, nothing else, and only who has it on (rules/core.js: seen)
        seen: async (not, n) => (await q`
          select s.name, (extract(epoch from p.updated_at) * 1000)::float8 as at from ${T.players} p ${here}
           where p.staff_id <> ${not} and p.data->'together' = 'true'::jsonb order by p.updated_at desc limit ${n}`).map(r => ({ name: first(r.name), at: r.at })),
        // TOGETHER: the animals of these ids that somebody else holds a ticket for (rules/hunt.js, stillFought): only the animal, not who
        running: async ids => (await q`
          select a.w from ${T.players} p
            cross join lateral jsonb_array_elements(case when jsonb_typeof(p.data->'near') = 'array' then p.data->'near' else '[]'::jsonb end) as h(t)
            cross join lateral jsonb_array_elements(case when jsonb_typeof(h.t->'animals') = 'array' then h.t->'animals' else '[]'::jsonb end) as a(w)
           where p.staff_id <> ${staff} and p.updated_at > now() - interval '15 minutes' and h.t->'out' is null and h.t->'held' is null and a.w->>'id' = any (string_to_array(${ids.join(',')}, ',')) limit 20`).map(r => r.w),
        // TOGETHER: what is known of these tickets of somebody else (rules/shared.js): what fell in that fight, or whether it is still open. Only the fight, not who
        won: async tickets => beyond((await q`
          with own as (select p.data from ${T.players} p where p.staff_id <> ${staff} and p.updated_at > now() - interval '3 days'), ids as (select string_to_array(${tickets.join(',')}, ',') as l)
          select f.w->>'id' as id, null as state, f.w as win from own cross join ids cross join lateral jsonb_array_elements(case when jsonb_typeof(own.data->'felled') = 'array' then own.data->'felled' else '[]'::jsonb end) as f(w) where f.w->>'id' = any (ids.l)
          union all
          select h.t->>'id', case when h.t->'out' is not null then 'done' when h.t->'held' is not null then 'held' else 'open' end, null::jsonb from own cross join ids cross join lateral jsonb_array_elements(
            (case when jsonb_typeof(own.data->'near') = 'array' then own.data->'near' else '[]'::jsonb end) || (case when jsonb_typeof(own.data->'hunts') = 'array' then own.data->'hunts' else '[]'::jsonb end) || (case when jsonb_typeof(own.data->'hunt') = 'object' then jsonb_build_array(own.data->'hunt') else '[]'::jsonb end)) as h(t) where h.t->>'id' = any (ids.l)
          union all
          select f.id::text, 'done', null::jsonb from ${T.fights} f where f.staff_id <> ${staff} and f.result is not null and f.id = any (string_to_array(${tickets.filter(id => UUID.test(id)).join(',')}, ',')::uuid[])
          limit 40`).map(r => ({ id: r.id, ...(r.state && { state: r.state }), ...(r.win && { win: r.win }) })), tickets),
        visits: async (id, since) => (await q`select count(*)::int as n from ${T.duels} where kind = 'rival' and vs = ${'r:' + id} and done_at > ${when(since)}`)[0].n,
      });
    }),
  };
}
