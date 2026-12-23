-- Wolkentuin, second round (docs/ECHO-ISLES-2.md): the fights in the field. Run once in Prikklok's Supabase project, after
-- echo.sql and before the new Edge Function echo. It only adds one table; nothing that exists changes, and running it twice
-- does no harm. Stones, lanterns, party, pages, temples and trials are in echo_players.data, moves and health in
-- echo_creatures.data: no new columns are needed for those.
--
-- Only the Edge Function echo reads and writes it, like the other echo tables.

-- the server fixes both sides and the seed first, plays the same fight again with your choices at the end, and decides
create table if not exists public.echo_fights (
  id         uuid primary key,
  staff_id   uuid not null references public.staff (id) on delete cascade,
  kind       text not null check (kind in ('wild', 'trainer')),
  vs         text not null check (length(vs) <= 80), -- a wild one, or a trainer (temples.js)
  seed       bigint not null,
  data       jsonb not null,                   -- { mine, theirs, skill, luck }: the rest of what createField needs
  at         timestamptz not null,
  result     jsonb,                            -- what the player was told; null: not finished (then it never happened)
  done_at    timestamptz
);
create index if not exists echo_fights_staff on public.echo_fights (staff_id, at);

alter table public.echo_fights enable row level security;
revoke all on public.echo_fights from public, anon, authenticated;
