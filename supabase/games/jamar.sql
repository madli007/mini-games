-- =====================================================================
--  JAMAR — ghosti (posnetki vnosov) najboljših tekov nivojev in dnevnega nivoja.
--  Idempotentno: lahko se požene večkrat. Zahteva supabase/schema.sql (profiles, shema private).
--
--  jamar_levels  — najmanjši mogoči čas nivoja (ms) za zavrnitev nemogočih časov. Blok LEVELS je usklajen z
--                  games/jamar/nav.js → minFrames (test v tests/jamar.js; po spremembi nivoja posodobi oboje).
--  jamar_ghosts  — en ghost na (igralec, level); berejo vsi prijavljeni, piše se SAMO prek RPC jamar_save_ghost.
--                  level 'nivo:<svet>-<n>': time_ms = čas končanega nivoja brez nadgradenj, MANJ je bolje;
--                  level 'dnevni:<YYYY-MM-DD>': time_ms = točke prvega poskusa dneva, VEČ je bolje.
--                  data = base64(JSON posnetka) ≤ 12.000 znakov. Stolpec mirror je zaradi skupnega API-ja (vedno false).
-- =====================================================================

create table if not exists public.jamar_levels (
  level   text primary key check (level ~ '^nivo:[1-5]-[1-3]$'),
  min_ms  int not null check (min_ms > 0 and min_ms < 600000)
);
alter table public.jamar_levels enable row level security;
drop policy if exists jamar_levels_select on public.jamar_levels;
create policy jamar_levels_select on public.jamar_levels for select to authenticated using (true);
revoke all on table public.jamar_levels from anon, authenticated;
grant select on table public.jamar_levels to authenticated;

create table if not exists public.jamar_ghosts (
  user_id     uuid not null references public.profiles(id) on delete cascade,
  level       text not null check (level ~ '^(nivo:[1-5]-[1-3]|dnevni:[0-9]{4}-[0-9]{2}-[0-9]{2})$'),
  mirror      boolean not null default false check (not mirror),
  time_ms     int not null check (time_ms > 0 and time_ms < 100000000),
  data        text not null check (char_length(data) <= 12000),
  created_at  timestamptz not null default now(),
  primary key (user_id, level, mirror)
);
create index if not exists jamar_ghosts_board on public.jamar_ghosts (level, mirror, time_ms);

alter table public.jamar_ghosts enable row level security;
drop policy if exists jamar_ghosts_select on public.jamar_ghosts;
create policy jamar_ghosts_select on public.jamar_ghosts for select to authenticated using (true);
-- brez insert/update/delete pravil: pisanje samo prek private.jamar_save_ghost
revoke all on table public.jamar_ghosts from anon, authenticated;
grant select on table public.jamar_ghosts to authenticated;

-- Shrani ghost, če je rezultat boljši od mojega prejšnjega: smer po predponi level
-- ('nivo:' → manjši čas, 'dnevni:' → več točk). Dnevni ghost le za današnji ali včerajšnji dan (časovni pas).
-- Napake: not_authenticated, no_profile, unknown_level, impossible_time, ghost_too_big
create or replace function private.jamar_save_ghost(p_level text, p_mirror boolean, p_time_ms int, p_data text)
returns json language plpgsql security definer set search_path = '' as $$
declare
  uid   uuid := auth.uid();
  lo    int;
  day   date;
  n     int;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  perform 1 from public.profiles p where p.id = uid;
  if not found then raise exception 'no_profile'; end if;
  if coalesce(p_mirror, false) or p_level is null then raise exception 'unknown_level'; end if;
  if p_data is null or char_length(p_data) > 12000 or p_data !~ '^[A-Za-z0-9+/=]+$' then raise exception 'ghost_too_big'; end if;
  if p_level ~ '^nivo:[1-5]-[1-3]$' then
    select s.min_ms into lo from public.jamar_levels s where s.level = p_level;
    if lo is null then raise exception 'unknown_level'; end if;
    if p_time_ms is null or p_time_ms < lo or p_time_ms >= 3600000 then raise exception 'impossible_time'; end if;
    insert into public.jamar_ghosts as g (user_id, level, mirror, time_ms, data)
      values (uid, p_level, false, p_time_ms, p_data)
    on conflict (user_id, level, mirror) do update
      set time_ms = excluded.time_ms, data = excluded.data, created_at = now()
      where g.time_ms > excluded.time_ms;
  elsif p_level ~ '^dnevni:[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
    day := substr(p_level, 8)::date;
    if day < (now() at time zone 'Europe/Ljubljana')::date - 1 or day > (now() at time zone 'Europe/Ljubljana')::date then raise exception 'unknown_level'; end if;
    -- dnevni nivo: 8–10 kosov; več kot 1.000.000 točk ni mogoče
    if p_time_ms is null or p_time_ms < 1 or p_time_ms > 1000000 then raise exception 'impossible_time'; end if;
    insert into public.jamar_ghosts as g (user_id, level, mirror, time_ms, data)
      values (uid, p_level, false, p_time_ms, p_data)
    on conflict (user_id, level, mirror) do update
      set time_ms = excluded.time_ms, data = excluded.data, created_at = now()
      where g.time_ms < excluded.time_ms;
  else
    raise exception 'unknown_level';
  end if;
  get diagnostics n = row_count;
  return json_build_object('saved', n > 0);
end $$;
revoke all on function private.jamar_save_ghost(text, boolean, int, text) from public, anon;
grant execute on function private.jamar_save_ghost(text, boolean, int, text) to authenticated;

create or replace function public.jamar_save_ghost(p_level text, p_mirror boolean, p_time_ms int, p_data text)
returns json language sql security invoker set search_path = '' as $$
  select private.jamar_save_ghost(p_level, p_mirror, p_time_ms, p_data);
$$;
revoke all on function public.jamar_save_ghost(text, boolean, int, text) from public, anon;
grant execute on function public.jamar_save_ghost(text, boolean, int, text) to authenticated;

-- BEGIN LEVELS (games/jamar/nav.js → minFrames · 1000 / 60)
insert into public.jamar_levels (level, min_ms) values
  ('nivo:1-1', 33667),
  ('nivo:1-2', 27383),
  ('nivo:1-3', 34500),
  ('nivo:2-1', 41517),
  ('nivo:2-2', 39950),
  ('nivo:2-3', 22100),
  ('nivo:3-1', 27967),
  ('nivo:3-2', 27600),
  ('nivo:3-3', 38800),
  ('nivo:4-1', 26733),
  ('nivo:4-2', 45183),
  ('nivo:4-3', 56150),
  ('nivo:5-1', 31100)
on conflict (level) do update set min_ms = excluded.min_ms;
-- END LEVELS
