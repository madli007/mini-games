-- =====================================================================
--  KAMNITO KOLO — ghosti (posnetki vnosov) najboljših tekov odsekov in dnevne proge.
--  Idempotentno: lahko se požene večkrat. Zahteva supabase/schema.sql (profiles, shema private).
--
--  kolo_sections — najmanjši mogoči čas odseka (ms; vsak odsek na 5. stopnji brez zaviranja, −15 %) za zavrnitev
--                  nemogočih časov. Blok SECTIONS je usklajen z games/kolo/race.js → minFrames (test v tests/kolo.js).
--  kolo_ghosts   — en ghost na (igralec, level); berejo vsi prijavljeni, piše se SAMO prek RPC kolo_save_ghost.
--                  level 'odsek:<n>' (1–18): time_ms = čas teka brez napake, MANJ je bolje;
--                  level 'dnevna:<YYYY-MM-DD>': time_ms = točke dnevnega teka, VEČ je bolje.
--                  data = base64(JSON posnetka) ≤ 12.000 znakov. Stolpec mirror je zaradi skupnega API-ja (vedno false).
-- =====================================================================

create table if not exists public.kolo_sections (
  level   text primary key check (level ~ '^odsek:([1-9]|1[0-8])$'),
  min_ms  int not null check (min_ms > 0 and min_ms < 600000)
);
alter table public.kolo_sections enable row level security;
drop policy if exists kolo_sections_select on public.kolo_sections;
create policy kolo_sections_select on public.kolo_sections for select to authenticated using (true);
revoke all on table public.kolo_sections from anon, authenticated;
grant select on table public.kolo_sections to authenticated;

create table if not exists public.kolo_ghosts (
  user_id     uuid not null references public.profiles(id) on delete cascade,
  level       text not null check (level ~ '^(odsek:([1-9]|1[0-8])|dnevna:[0-9]{4}-[0-9]{2}-[0-9]{2})$'),
  mirror      boolean not null default false check (not mirror),
  time_ms     int not null check (time_ms > 0 and time_ms < 100000000),
  data        text not null check (char_length(data) <= 12000),
  created_at  timestamptz not null default now(),
  primary key (user_id, level, mirror)
);
create index if not exists kolo_ghosts_board on public.kolo_ghosts (level, mirror, time_ms);

alter table public.kolo_ghosts enable row level security;
drop policy if exists kolo_ghosts_select on public.kolo_ghosts;
create policy kolo_ghosts_select on public.kolo_ghosts for select to authenticated using (true);
-- brez insert/update/delete pravil: pisanje samo prek private.kolo_save_ghost
revoke all on table public.kolo_ghosts from anon, authenticated;
grant select on table public.kolo_ghosts to authenticated;

-- Shrani ghost, če je rezultat boljši od mojega prejšnjega: smer po predponi level
-- ('odsek:' → manjši čas, 'dnevna:' → več točk). Dnevni ghost le za današnji ali včerajšnji dan (časovni pas).
-- Napake: not_authenticated, no_profile, unknown_level, impossible_time, ghost_too_big
create or replace function private.kolo_save_ghost(p_level text, p_mirror boolean, p_time_ms int, p_data text)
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
  if p_level ~ '^odsek:([1-9]|1[0-8])$' then
    select s.min_ms into lo from public.kolo_sections s where s.level = p_level;
    if lo is null then raise exception 'unknown_level'; end if;
    if p_time_ms is null or p_time_ms < lo or p_time_ms >= 3600000 then raise exception 'impossible_time'; end if;
    insert into public.kolo_ghosts as g (user_id, level, mirror, time_ms, data)
      values (uid, p_level, false, p_time_ms, p_data)
    on conflict (user_id, level, mirror) do update
      set time_ms = excluded.time_ms, data = excluded.data, created_at = now()
      where g.time_ms > excluded.time_ms;
  elsif p_level ~ '^dnevna:[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
    day := substr(p_level, 8)::date;
    if day < (now() at time zone 'Europe/Ljubljana')::date - 1 or day > (now() at time zone 'Europe/Ljubljana')::date then raise exception 'unknown_level'; end if;
    -- dnevna proga: 6 kratkih odsekov; več kot 2.000.000 točk ni mogoče
    if p_time_ms is null or p_time_ms < 1 or p_time_ms > 2000000 then raise exception 'impossible_time'; end if;
    insert into public.kolo_ghosts as g (user_id, level, mirror, time_ms, data)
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
revoke all on function private.kolo_save_ghost(text, boolean, int, text) from public, anon;
grant execute on function private.kolo_save_ghost(text, boolean, int, text) to authenticated;

create or replace function public.kolo_save_ghost(p_level text, p_mirror boolean, p_time_ms int, p_data text)
returns json language sql security invoker set search_path = '' as $$
  select private.kolo_save_ghost(p_level, p_mirror, p_time_ms, p_data);
$$;
revoke all on function public.kolo_save_ghost(text, boolean, int, text) from public, anon;
grant execute on function public.kolo_save_ghost(text, boolean, int, text) to authenticated;

-- BEGIN SECTIONS (games/kolo/race.js → minFrames · 1000 / 60)
insert into public.kolo_sections (level, min_ms) values
  ('odsek:1', 51050),
  ('odsek:2', 43633),
  ('odsek:3', 37483),
  ('odsek:4', 34866),
  ('odsek:5', 50133),
  ('odsek:6', 31433),
  ('odsek:7', 45200),
  ('odsek:8', 36733),
  ('odsek:9', 35966),
  ('odsek:10', 40050),
  ('odsek:11', 55016),
  ('odsek:12', 30683),
  ('odsek:13', 34083),
  ('odsek:14', 39716),
  ('odsek:15', 35083),
  ('odsek:16', 33250),
  ('odsek:17', 35083),
  ('odsek:18', 34516)
on conflict (level) do update set min_ms = excluded.min_ms;
-- END SECTIONS
