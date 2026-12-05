-- =====================================================================
--  LETALSKA PATRULJA — ghosti (posnetki vnosov najboljših tekov) za predvajanje z lestvice
--  Idempotentno: lahko se požene večkrat. Zahteva supabase/schema.sql (profiles, shema private).
--  Vzorec: supabase/games/skoki.sql (»več je bolje«).
--
--  patrulja_ghosts — en ghost na (igralec, level); level = 'dnevni:YYYY-MM-DD' (prvi poskus dnevnega nivoja)
--                    ali 'kampanja' (najboljša kampanja, če je posnetek pod mejo velikosti).
--                    Berejo vsi prijavljeni, piše se SAMO prek RPC patrulja_save_ghost (le BOLJŠI rezultat).
--  time_ms = točke teka (ime zaradi skupnega API-ja), data = koda posnetka (base64url JSON, games/patrulja/replay.js).
--  Klient: hub.saveGhost({ level, timeMs: točke, data, order: 'desc' }), hub.getGhost({ level, userId }).
-- =====================================================================

create table if not exists public.patrulja_ghosts (
  user_id     uuid not null references public.profiles(id) on delete cascade,
  level       text not null check (level ~ '^(dnevni:[0-9]{4}-[0-9]{2}-[0-9]{2}|kampanja)$'),
  mirror      boolean not null default false,
  time_ms     int not null check (time_ms > 0 and time_ms <= 20000000),
  data        text not null check (char_length(data) <= 14000),
  created_at  timestamptz not null default now(),
  primary key (user_id, level, mirror)
);
create index if not exists patrulja_ghosts_board on public.patrulja_ghosts (level, mirror, time_ms desc);

alter table public.patrulja_ghosts enable row level security;
drop policy if exists patrulja_ghosts_select on public.patrulja_ghosts;
create policy patrulja_ghosts_select on public.patrulja_ghosts for select to authenticated using (true);
-- brez insert/update/delete pravil: pisanje samo prek private.patrulja_save_ghost
revoke all on table public.patrulja_ghosts from anon, authenticated;
grant select on table public.patrulja_ghosts to authenticated;

-- Shrani ghost, če je rezultat VEČJI od mojega prejšnjega na tem levelu.
-- Napake: not_authenticated, no_profile, unknown_level, impossible_score, ghost_too_big
--   impossible_score: točke niso večkratnik 50, dnevni > 1.000.000, kampanja > 20.000.000
--   ghost_too_big: več kot 14.000 znakov ali ni base64url (posnetek ≤ 10 kB JSON, replay.js MAX_BYTES)
create or replace function private.patrulja_save_ghost(p_level text, p_mirror boolean, p_time_ms int, p_data text)
returns json language plpgsql security definer set search_path = '' as $$
declare
  uid   uuid := auth.uid();
  cap   int;
  n     int;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  perform 1 from public.profiles p where p.id = uid;
  if not found then raise exception 'no_profile'; end if;
  if p_level is null or p_level !~ '^(dnevni:[0-9]{4}-[0-9]{2}-[0-9]{2}|kampanja)$' then raise exception 'unknown_level'; end if;
  cap := case when p_level = 'kampanja' then 20000000 else 1000000 end;
  if p_time_ms is null or p_time_ms <= 0 or p_time_ms > cap or p_time_ms % 50 <> 0 then raise exception 'impossible_score'; end if;
  if p_data is null or char_length(p_data) > 14000 or p_data !~ '^[A-Za-z0-9_-]+$' then raise exception 'ghost_too_big'; end if;

  insert into public.patrulja_ghosts as g (user_id, level, mirror, time_ms, data)
    values (uid, p_level, coalesce(p_mirror, false), p_time_ms, p_data)
  on conflict (user_id, level, mirror) do update
    set time_ms = excluded.time_ms, data = excluded.data, created_at = now()
    where g.time_ms < excluded.time_ms;
  get diagnostics n = row_count;
  return json_build_object('saved', n > 0);
end $$;
revoke all on function private.patrulja_save_ghost(text, boolean, int, text) from public, anon;
grant execute on function private.patrulja_save_ghost(text, boolean, int, text) to authenticated;

create or replace function public.patrulja_save_ghost(p_level text, p_mirror boolean, p_time_ms int, p_data text)
returns json language sql security invoker set search_path = '' as $$
  select private.patrulja_save_ghost(p_level, p_mirror, p_time_ms, p_data);
$$;
revoke all on function public.patrulja_save_ghost(text, boolean, int, text) from public, anon;
grant execute on function public.patrulja_save_ghost(text, boolean, int, text) to authenticated;
