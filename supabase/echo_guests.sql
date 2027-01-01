-- ECHO ISLES: GUESTS. People from outside who were invited to play the game, and nothing else. Run after echo.sql and echo2.sql;
-- running it twice does no harm. It only adds: a schema of its own, nothing that exists is touched.
-- A guest is never a row in public.staff, and no table here points at staff. The four tables of players are the same as those
-- of colleagues and keep the same names and columns (staff_id is here the id of the GUEST), so that one db.js serves both.
-- Only the Edge Function `echo` reads and writes here (supabase/functions/echo/guests.js, db.js).
--   order of going live: this file first, then the function, then the page. Colleagues never touch this schema.

create schema if not exists echo_guest;
revoke all on schema echo_guest from public, anon, authenticated;

-- a link the owner made. Only the hash of its code is kept: whoever reads this table can invite nobody
create table if not exists echo_guest.invites (
  id         uuid primary key default gen_random_uuid(),
  code_hash  text not null unique check (code_hash ~ '^[0-9a-f]{64}$'),
  made_by    uuid not null,                     -- the owner; on purpose without a link to staff
  max_people smallint not null default 1 check (max_people between 1 and 20),
  used       smallint not null default 0 check (used >= 0 and used <= max_people),
  made_at    timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  revoked_at timestamptz                        -- taken back: nobody new comes in with it
);

create table if not exists echo_guest.guests (
  id         uuid primary key default gen_random_uuid(),
  name       text check (char_length(name) between 2 and 14), -- a play name, chosen by the guest; emptied some weeks after somebody is removed
  key_hash   text not null unique check (key_hash ~ '^[0-9a-f]{64}$'),
  invite     uuid not null references echo_guest.invites (id),
  active     boolean not null default true,     -- false: removed, the key opens nothing any more
  created_at timestamptz not null default now(),
  last_seen  timestamptz not null default now(),
  removed_at timestamptz,
  check (name is not null or not active)
);
create index if not exists echo_guests_invite on echo_guest.guests (invite);

-- how often somebody tried to come in, and how much each guest asks. `who` is a hash that changes every day (never an address) or the id of a guest;
-- old rows are cleared by the function
create table if not exists echo_guest.tries (
  who  text not null check (length(who) <= 64),
  slot bigint not null,
  n    int not null default 1,
  primary key (who, slot)
);

-- the players: as supabase/echo.sql and echo2.sql, with the guest in place of the colleague
create table if not exists echo_guest.echo_players (
  staff_id   uuid primary key references echo_guest.guests (id) on delete cascade,
  rev        int not null default 0,
  share      boolean not null default false,
  fight      uuid[] not null default '{}',
  data       jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists echo_guest.echo_creatures (
  id         uuid primary key,
  staff_id   uuid not null references echo_guest.guests (id) on delete cascade,
  species    text not null check (species ~ '^[a-z]{2,20}$'),
  stage      smallint not null default 0 check (stage in (0, 1)),
  level      smallint not null check (level between 1 and 100),
  xp         int not null default 0 check (xp >= 0),
  temper     text not null check (temper ~ '^[a-z]{2,20}$'),
  hue        text not null default 'plain' check (hue ~ '^[a-z]{2,20}$'),
  hearts     smallint not null default 0 check (hearts between 0 and 5),
  data       jsonb not null default '{}',
  met_at     timestamptz not null default now(),
  left_at    timestamptz
);
create index if not exists echo_creatures_staff on echo_guest.echo_creatures (staff_id) where left_at is null;

create table if not exists echo_guest.echo_duels (
  id         uuid primary key,
  staff_id   uuid not null references echo_guest.guests (id) on delete cascade,
  kind       text not null check (kind in ('keeper', 'rival', 'spar')),
  vs         text not null check (length(vs) <= 80),
  seed       bigint not null,
  a          jsonb not null,
  b          jsonb not null,
  at         timestamptz not null,
  won        boolean,
  done_at    timestamptz
);
create index if not exists echo_duels_staff on echo_guest.echo_duels (staff_id, at);
create index if not exists echo_duels_rival on echo_guest.echo_duels (vs, done_at) where kind = 'rival';

create table if not exists echo_guest.echo_fights (
  id         uuid primary key,
  staff_id   uuid not null references echo_guest.guests (id) on delete cascade,
  kind       text not null check (kind in ('wild', 'trainer')),
  vs         text not null check (length(vs) <= 80),
  seed       bigint not null,
  data       jsonb not null,
  at         timestamptz not null,
  result     jsonb,
  done_at    timestamptz
);
create index if not exists echo_fights_staff on echo_guest.echo_fights (staff_id, at);

-- board games: as supabase/echo3.sql. A table of its own, so a guest never sits at the table of a colleague
create table if not exists echo_guest.echo_boards (
  id         text primary key check (id ~ '^[a-z]{8}$'),
  data       jsonb not null,
  updated_at timestamptz not null
);
create index if not exists echo_boards_updated on echo_guest.echo_boards (updated_at);

-- no policies: with row level security on, nobody but the function gets in, also if somebody ever grants too much
alter table echo_guest.invites        enable row level security;
alter table echo_guest.guests         enable row level security;
alter table echo_guest.tries          enable row level security;
alter table echo_guest.echo_players   enable row level security;
alter table echo_guest.echo_creatures enable row level security;
alter table echo_guest.echo_duels     enable row level security;
alter table echo_guest.echo_fights    enable row level security;
alter table echo_guest.echo_boards    enable row level security;
revoke all on all tables in schema echo_guest from public, anon, authenticated;
