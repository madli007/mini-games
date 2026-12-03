-- =====================================================================
--  MOTORIST — ghosti (posnetki najboljših voženj na progo)
--  Idempotentno: lahko se požene večkrat. Zahteva supabase/schema.sql (profiles, shema private).
--
--  motorist_tracks — uradne proge in zlati časi (za zavrnitev nemogočih časov); blok TRACKS zapiše tools/motorist-tracks.mjs
--  motorist_ghosts — en ghost na (igralec, proga); berejo vsi prijavljeni, piše se SAMO prek RPC motorist_save_ghost
--                    (le manjši rezultat, omejena velikost). time_ms = čas + 5000 ms na napako. Stolpec mirror je
--                    zaradi skupnega API-ja hub.saveGhost/getGhosts (vedno false).
-- =====================================================================

create table if not exists public.motorist_tracks (
  level    text primary key check (level ~ '^[a-z0-9-]{2,40}$'),
  gold_ms  int not null check (gold_ms > 0 and gold_ms < 1000000)
);
alter table public.motorist_tracks enable row level security;
drop policy if exists motorist_tracks_select on public.motorist_tracks;
create policy motorist_tracks_select on public.motorist_tracks for select to authenticated using (true);
revoke all on table public.motorist_tracks from anon, authenticated;
grant select on table public.motorist_tracks to authenticated;

create table if not exists public.motorist_ghosts (
  user_id     uuid not null references public.profiles(id) on delete cascade,
  level       text not null references public.motorist_tracks(level) on delete cascade,
  mirror      boolean not null default false check (not mirror),
  time_ms     int not null check (time_ms > 0 and time_ms < 3600000),
  data        text not null check (char_length(data) <= 60000),
  created_at  timestamptz not null default now(),
  primary key (user_id, level, mirror)
);
create index if not exists motorist_ghosts_board on public.motorist_ghosts (level, mirror, time_ms);

alter table public.motorist_ghosts enable row level security;
drop policy if exists motorist_ghosts_select on public.motorist_ghosts;
create policy motorist_ghosts_select on public.motorist_ghosts for select to authenticated using (true);
-- brez insert/update/delete pravil: pisanje samo prek private.motorist_save_ghost
revoke all on table public.motorist_ghosts from anon, authenticated;
grant select on table public.motorist_ghosts to authenticated;

-- Shrani ghost, če je rezultat manjši od mojega prejšnjega na tej progi.
-- Napake: not_authenticated, no_profile, unknown_level, impossible_time (pod 40 % zlatega časa), ghost_too_big
create or replace function private.motorist_save_ghost(p_level text, p_mirror boolean, p_time_ms int, p_data text)
returns json language plpgsql security definer set search_path = '' as $$
declare
  uid   uuid := auth.uid();
  gold  int;
  n     int;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  perform 1 from public.profiles p where p.id = uid;
  if not found then raise exception 'no_profile'; end if;
  select t.gold_ms into gold from public.motorist_tracks t where t.level = p_level;
  if gold is null or coalesce(p_mirror, false) then raise exception 'unknown_level'; end if;
  if p_time_ms is null or p_time_ms < gold * 0.4 or p_time_ms >= 3600000 then raise exception 'impossible_time'; end if;
  if p_data is null or char_length(p_data) > 60000 or p_data !~ '^[0-9]{6}[A-Za-z0-9+/=]+$' then raise exception 'ghost_too_big'; end if;

  insert into public.motorist_ghosts as g (user_id, level, mirror, time_ms, data)
    values (uid, p_level, false, p_time_ms, p_data)
  on conflict (user_id, level, mirror) do update
    set time_ms = excluded.time_ms, data = excluded.data, created_at = now()
    where g.time_ms > excluded.time_ms;
  get diagnostics n = row_count;
  return json_build_object('saved', n > 0);
end $$;
revoke all on function private.motorist_save_ghost(text, boolean, int, text) from public, anon;
grant execute on function private.motorist_save_ghost(text, boolean, int, text) to authenticated;

create or replace function public.motorist_save_ghost(p_level text, p_mirror boolean, p_time_ms int, p_data text)
returns json language sql security invoker set search_path = '' as $$
  select private.motorist_save_ghost(p_level, p_mirror, p_time_ms, p_data);
$$;
revoke all on function public.motorist_save_ghost(text, boolean, int, text) from public, anon;
grant execute on function public.motorist_save_ghost(text, boolean, int, text) to authenticated;

-- BEGIN TRACKS (tools/motorist-tracks.mjs)
insert into public.motorist_tracks (level, gold_ms) values
  ('01-kamnolom', 31900),
  ('02-hlodi', 34300),
  ('03-gradbisce', 30300),
  ('04-zamrznjeno', 32900),
  ('05-tovarna', 42300),
  ('06-stara-skala', 38700),
  ('07-viharni-gozd', 41900),
  ('08-visoka-gradnja', 59800),
  ('09-ledeni-greben', 34900),
  ('10-neonska-noc', 47300)
on conflict (level) do update set gold_ms = excluded.gold_ms;
-- END TRACKS
