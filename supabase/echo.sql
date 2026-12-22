-- Wolkentuin with creatures (docs/ECHO-ISLES.md): what everybody has in the game. Run once in Prikklok's
-- Supabase project. It only adds: three tables of their own, nothing that exists changes, and running
-- it twice does no harm.
--
-- Only the Edge Function echo (supabase/functions/echo) reads and writes them, with the database's own
-- login: the app cannot reach them. The rules of the game are in web/sky/echo/rules, not here.

-- one row per player; it is locked while something of that player changes
create table if not exists public.echo_players (
  staff_id   uuid primary key references public.staff (id) on delete cascade,
  rev        int not null default 0,          -- goes up with every change
  share      boolean not null default false,  -- colleagues may play against this team
  fight      uuid[] not null default '{}',    -- the team of three, in order
  data       jsonb,                           -- everything else (newPlayer in core.js); null: never played
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.echo_creatures (
  id         uuid primary key,
  staff_id   uuid not null references public.staff (id) on delete cascade,
  species    text not null check (species ~ '^[a-z]{2,20}$'),
  stage      smallint not null default 0 check (stage in (0, 1)), -- young, grown
  level      smallint not null check (level between 1 and 100),
  xp         int not null default 0 check (xp >= 0),
  temper     text not null check (temper ~ '^[a-z]{2,20}$'),
  hue        text not null default 'plain' check (hue ~ '^[a-z]{2,20}$'),
  hearts     smallint not null default 0 check (hearts between 0 and 5),
  data       jsonb not null default '{}',     -- the rest: where it came from, when it was petted
  met_at     timestamptz not null default now(),
  left_at    timestamptz                      -- set free: kept here, no longer in the game
);
create index if not exists echo_creatures_staff on public.echo_creatures (staff_id) where left_at is null;

-- the battles: the server fixes the teams and the seed first, plays the same battle again at the end, and decides
create table if not exists public.echo_duels (
  id         uuid primary key,
  staff_id   uuid not null references public.staff (id) on delete cascade,
  kind       text not null check (kind in ('keeper', 'rival', 'spar')),
  vs         text not null check (length(vs) <= 80), -- a keeper, a wild one, or r:<colleague>
  seed       bigint not null,
  a          jsonb not null,
  b          jsonb not null,
  at         timestamptz not null,
  won        boolean,                          -- null: not finished yet
  done_at    timestamptz
);
create index if not exists echo_duels_staff on public.echo_duels (staff_id, at);
create index if not exists echo_duels_rival on public.echo_duels (vs, done_at) where kind = 'rival';

alter table public.echo_players   enable row level security;
alter table public.echo_creatures enable row level security;
alter table public.echo_duels     enable row level security;
revoke all on public.echo_players, public.echo_creatures, public.echo_duels from public, anon, authenticated;
