-- Ejecuta este script en el SQL Editor de tu proyecto gratuito de Supabase
-- para activar la sincronización en tiempo real entre todos los móviles.

create table if not exists public.courts (
  id text primary key,
  data jsonb not null,
  created_at timestamptz default now()
);

create table if not exists public.players (
  id text primary key,
  data jsonb not null,
  created_at timestamptz default now()
);

create table if not exists public.messages (
  id text primary key,
  data jsonb not null,
  created_at timestamptz default now()
);

create table if not exists public.reports (
  id text primary key,
  data jsonb not null,
  created_at timestamptz default now()
);

-- Permitir lectura y escritura pública (sin contraseñas, acceso rápido por nick)
alter table public.courts enable row level security;
alter table public.players enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;

create policy "Public access courts" on public.courts for all using (true) with check (true);
create policy "Public access players" on public.players for all using (true) with check (true);
create policy "Public access messages" on public.messages for all using (true) with check (true);
create policy "Public access reports" on public.reports for all using (true) with check (true);

grant usage on schema public to anon, authenticated;
grant all on public.courts to anon, authenticated;
grant all on public.players to anon, authenticated;
grant all on public.messages to anon, authenticated;
grant all on public.reports to anon, authenticated;

-- Activar Realtime para actualizaciones en vivo entre móviles
alter publication supabase_realtime add table public.courts;
alter publication supabase_realtime add table public.players;
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.reports;
