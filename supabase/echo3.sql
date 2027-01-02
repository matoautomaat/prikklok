-- Wolkentuin, board games in the parks (web/sky/echo/rules/boards.js). Run once in Prikklok's Supabase project, before the new
-- Edge Function echo. It only adds one table; nothing that exists changes, and running it twice does no harm.
--
-- One row is one stone table with its game: who sits there (staff id, only for the service: a phone is never told), and the
-- pieces or cards. Only the Edge Function echo reads and writes it, like the other echo tables. Rows that nobody touched for two
-- days are removed by the function itself, so it stays small and nothing of a game is kept.
create table if not exists public.echo_boards (
  id         text primary key check (id ~ '^[a-z]{8}$'),
  data       jsonb not null,
  updated_at timestamptz not null
);
create index if not exists echo_boards_updated on public.echo_boards (updated_at);

alter table public.echo_boards enable row level security;
revoke all on public.echo_boards from public, anon, authenticated;
