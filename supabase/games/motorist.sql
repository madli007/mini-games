-- =====================================================================
--  MOTORIST — ghosti (posnetki najboljših voženj na progo), proge skupnosti, všečki, proga tedna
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
  level       text not null,   -- uradna proga ali 'custom:<uuid>' (veljavnost preveri RPC)
  mirror      boolean not null default false check (not mirror),
  time_ms     int not null check (time_ms > 0 and time_ms < 3600000),
  data        text not null check (char_length(data) <= 60000),
  created_at  timestamptz not null default now(),
  primary key (user_id, level, mirror)
);
create index if not exists motorist_ghosts_board on public.motorist_ghosts (level, mirror, time_ms);

alter table public.motorist_ghosts drop constraint if exists motorist_ghosts_level_fkey;
alter table public.motorist_ghosts drop constraint if exists motorist_ghosts_level_check;
alter table public.motorist_ghosts add constraint motorist_ghosts_level_check
  check (level ~ '^([a-z0-9-]{2,40}|custom:[0-9a-f-]{36})$');

alter table public.motorist_ghosts enable row level security;
drop policy if exists motorist_ghosts_select on public.motorist_ghosts;
create policy motorist_ghosts_select on public.motorist_ghosts for select to authenticated using (true);
-- brez insert/update/delete pravil: pisanje samo prek private.motorist_save_ghost
revoke all on table public.motorist_ghosts from anon, authenticated;
grant select on table public.motorist_ghosts to authenticated;

-- =====================================================================
--  PROGE SKUPNOSTI (urejevalnik → »Objavi«); imena tabel in RPC so kot pri Krogli, ker jih bere skupni hub API.
--  motorist_custom_levels — objavljene proge; berejo prijavljeni, avtor briše svoje (razen proge tekočega tedna),
--                           objava/posodobitev SAMO prek RPC motorist_publish_level
--  motorist_custom_plays, motorist_custom_likes — en zapis na igralca in progo
--  motorist_weekly        — izbrana proga tedna (level null = ta teden uradna proga)
--  Lestvice: public.game_scores, seed 'custom:<id>' in 'week:<leto-teden>'. width = dolžina (m), depth = število objektov.
-- =====================================================================
create table if not exists public.motorist_custom_levels (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  name        text not null check (char_length(name) between 2 and 40),
  hash        text not null check (hash ~ '^[0-9a-f]{8}$'),
  data        jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 60000),
  dev_ms      int not null check (dev_ms > 0 and dev_ms < 600000),
  width       smallint not null check (width between 1 and 820),
  depth       smallint not null check (depth between 0 and 200),
  theme       text not null check (theme in ('kamnolom', 'gozd', 'gradbisce', 'tovarna', 'zima', 'neon')),
  plays       int not null default 0,
  likes       int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, hash)
);
create index if not exists motorist_custom_levels_new on public.motorist_custom_levels (created_at desc);
create index if not exists motorist_custom_levels_popular on public.motorist_custom_levels (plays desc, created_at desc);
create index if not exists motorist_custom_levels_likes on public.motorist_custom_levels (likes desc, created_at desc);
alter table public.motorist_custom_levels enable row level security;

create table if not exists public.motorist_custom_plays (
  level_id    uuid not null references public.motorist_custom_levels(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (level_id, user_id)
);
create index if not exists motorist_custom_plays_user on public.motorist_custom_plays (user_id);
alter table public.motorist_custom_plays enable row level security;
drop policy if exists motorist_custom_plays_select on public.motorist_custom_plays;
create policy motorist_custom_plays_select on public.motorist_custom_plays for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.motorist_custom_plays from anon, authenticated;
grant select on table public.motorist_custom_plays to authenticated;

create table if not exists public.motorist_custom_likes (
  level_id    uuid not null references public.motorist_custom_levels(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (level_id, user_id)
);
create index if not exists motorist_custom_likes_user on public.motorist_custom_likes (user_id);
alter table public.motorist_custom_likes enable row level security;
drop policy if exists motorist_custom_likes_select on public.motorist_custom_likes;
create policy motorist_custom_likes_select on public.motorist_custom_likes for select to authenticated using (user_id = (select auth.uid()));
revoke all on table public.motorist_custom_likes from anon, authenticated;
grant select on table public.motorist_custom_likes to authenticated;

create table if not exists public.motorist_weekly (
  week   text primary key check (week ~ '^[0-9]{4}-W[0-9]{2}$'),
  level  uuid references public.motorist_custom_levels(id) on delete set null
);
create index if not exists motorist_weekly_level on public.motorist_weekly (level);
alter table public.motorist_weekly enable row level security;
drop policy if exists motorist_weekly_select on public.motorist_weekly;
create policy motorist_weekly_select on public.motorist_weekly for select to authenticated using (true);
revoke all on table public.motorist_weekly from anon, authenticated;
grant select on table public.motorist_weekly to authenticated;

create or replace function private.motorist_week()
returns text language sql stable set search_path = '' as $$
  select to_char(now() at time zone 'Europe/Ljubljana', 'IYYY-"W"IW');
$$;
revoke all on function private.motorist_week() from public, anon;
grant execute on function private.motorist_week() to authenticated;

drop policy if exists motorist_custom_levels_select on public.motorist_custom_levels;
create policy motorist_custom_levels_select on public.motorist_custom_levels for select to authenticated using (true);
drop policy if exists motorist_custom_levels_delete on public.motorist_custom_levels;
create policy motorist_custom_levels_delete on public.motorist_custom_levels for delete to authenticated
  using (user_id = (select auth.uid())
    and not exists (select 1 from public.motorist_weekly w where w.level = motorist_custom_levels.id and w.week = private.motorist_week()));
revoke all on table public.motorist_custom_levels from anon, authenticated;
grant select, delete on table public.motorist_custom_levels to authenticated;

-- ghosti izbrisane proge
create or replace function private.motorist_level_deleted()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.motorist_ghosts g where g.level = 'custom:' || old.id::text;
  return old;
end $$;
revoke all on function private.motorist_level_deleted() from public, anon, authenticated;
drop trigger if exists motorist_level_deleted on public.motorist_custom_levels;
create trigger motorist_level_deleted after delete on public.motorist_custom_levels
  for each row execute function private.motorist_level_deleted();

-- Objavi progo ali posodobi svojo z istim hash. p_replace: moja starejša objava, ki jo nova nadomesti (razen proge tedna).
-- Napake: not_authenticated, no_profile, invalid_level, level_too_big, too_many_levels (največ 20 na igralca)
create or replace function private.motorist_publish_level(p_name text, p_hash text, p_data jsonb, p_dev_ms int, p_replace uuid default null)
returns json language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  nm   text := btrim(coalesce(p_name, ''));
  th   text;
  len  int;
  nobj int;
  cnt  int;
  lid  uuid;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  perform 1 from public.profiles p where p.id = uid for update;   -- vzporedne objave istega igralca čakajo (meja 20)
  if not found then raise exception 'no_profile'; end if;
  if p_data is null or coalesce(jsonb_typeof(p_data), '') <> 'object' or char_length(nm) not between 2 and 40
     or coalesce(p_hash, '') !~ '^[0-9a-f]{8}$' or p_dev_ms is null or p_dev_ms < 1000 or p_dev_ms >= 600000 then raise exception 'invalid_level'; end if;
  if octet_length(p_data::text) > 60000 then raise exception 'level_too_big'; end if;
  if coalesce(jsonb_typeof(p_data->'terrain'), '') <> 'array' or coalesce(jsonb_typeof(p_data->'objects'), '') <> 'array'
     or coalesce(jsonb_typeof(p_data->'checkpoints'), '') <> 'array' or coalesce(jsonb_typeof(p_data->'start'->'x'), '') <> 'number'
     or coalesce(jsonb_typeof(p_data->'finish'->'x'), '') <> 'number' then raise exception 'invalid_level'; end if;
  if jsonb_array_length(p_data->'terrain') not between 1 and 80 or jsonb_array_length(p_data->'objects') > 200
     or jsonb_array_length(p_data->'checkpoints') > 30 then raise exception 'invalid_level'; end if;
  if abs((p_data->'start'->>'x')::numeric) > 2000 or abs((p_data->'finish'->>'x')::numeric) > 2000 then raise exception 'invalid_level'; end if;
  th := p_data->>'theme';
  nobj := jsonb_array_length(p_data->'objects');
  len := round((p_data->'finish'->>'x')::numeric - (p_data->'start'->>'x')::numeric);
  if th is null or th not in ('kamnolom', 'gozd', 'gradbisce', 'tovarna', 'zima', 'neon') or len not between 1 and 820 then raise exception 'invalid_level'; end if;

  update public.motorist_custom_levels l set name = nm, data = p_data, dev_ms = least(l.dev_ms, p_dev_ms), width = len, depth = nobj, theme = th, updated_at = now()
    where l.user_id = uid and l.hash = p_hash returning l.id into lid;
  if lid is not null then return json_build_object('id', lid, 'updated', true); end if;

  if p_replace is not null then
    delete from public.motorist_custom_levels l where l.id = p_replace and l.user_id = uid
      and not exists (select 1 from public.motorist_weekly w where w.level = l.id and w.week = private.motorist_week());
  end if;
  select count(*) into cnt from public.motorist_custom_levels l where l.user_id = uid;
  if cnt >= 20 then raise exception 'too_many_levels'; end if;
  insert into public.motorist_custom_levels (user_id, name, hash, data, dev_ms, width, depth, theme)
    values (uid, nm, p_hash, p_data, p_dev_ms, len, nobj, th) returning id into lid;
  return json_build_object('id', lid, 'updated', false);
end $$;
revoke all on function private.motorist_publish_level(text, text, jsonb, int, uuid) from public, anon;
grant execute on function private.motorist_publish_level(text, text, jsonb, int, uuid) to authenticated;
create or replace function public.motorist_publish_level(p_name text, p_hash text, p_data jsonb, p_dev_ms int, p_replace uuid default null)
returns json language sql security invoker set search_path = '' as $$
  select private.motorist_publish_level(p_name, p_hash, p_data, p_dev_ms, p_replace);
$$;
revoke all on function public.motorist_publish_level(text, text, jsonb, int, uuid) from public, anon;
grant execute on function public.motorist_publish_level(text, text, jsonb, int, uuid) to authenticated;

-- Proga je bila prevožena: vsak igralec šteje enkrat, avtor ne šteje. Vrne true ob prvem.
create or replace function private.motorist_level_played(p_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  n   int;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  perform 1 from public.profiles p where p.id = uid;
  if not found then raise exception 'no_profile'; end if;
  insert into public.motorist_custom_plays (level_id, user_id)
    select l.id, uid from public.motorist_custom_levels l where l.id = p_id and l.user_id <> uid
  on conflict do nothing;
  get diagnostics n = row_count;
  if n > 0 then update public.motorist_custom_levels l set plays = l.plays + 1 where l.id = p_id; end if;
  return n > 0;
end $$;
revoke all on function private.motorist_level_played(uuid) from public, anon;
grant execute on function private.motorist_level_played(uuid) to authenticated;
create or replace function public.motorist_level_played(p_id uuid)
returns boolean language sql security invoker set search_path = '' as $$
  select private.motorist_level_played(p_id);
$$;
revoke all on function public.motorist_level_played(uuid) from public, anon;
grant execute on function public.motorist_level_played(uuid) to authenticated;

-- Všeček da/ne (svoje proge ni mogoče všečkati). Vrne novo število všečkov.
create or replace function private.motorist_level_like(p_id uuid, p_on boolean)
returns int language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  n   int;
  r   int;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  perform 1 from public.profiles p where p.id = uid;
  if not found then raise exception 'no_profile'; end if;
  if p_on then
    insert into public.motorist_custom_likes (level_id, user_id)
      select l.id, uid from public.motorist_custom_levels l where l.id = p_id and l.user_id <> uid
    on conflict do nothing;
    get diagnostics n = row_count;
  else
    delete from public.motorist_custom_likes k where k.level_id = p_id and k.user_id = uid;
    get diagnostics n = row_count;
    n := -n;
  end if;
  update public.motorist_custom_levels l set likes = l.likes + n where l.id = p_id returning l.likes into r;
  return r;
end $$;
revoke all on function private.motorist_level_like(uuid, boolean) from public, anon;
grant execute on function private.motorist_level_like(uuid, boolean) to authenticated;
create or replace function public.motorist_level_like(p_id uuid, p_on boolean)
returns int language sql security invoker set search_path = '' as $$
  select private.motorist_level_like(p_id, p_on);
$$;
revoke all on function public.motorist_level_like(uuid, boolean) from public, anon;
grant execute on function public.motorist_level_like(uuid, boolean) to authenticated;

-- Proga tega tedna (prvi klic v tednu jo izbere in shrani): objavljena pred začetkom tedna, vsaj 3 igralci.
create or replace function private.motorist_weekly_level()
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  wk  text := private.motorist_week();
  t0  timestamptz := date_trunc('week', now() at time zone 'Europe/Ljubljana') at time zone 'Europe/Ljubljana';
  lid uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select w.level into lid from public.motorist_weekly w where w.week = wk;
  if found then return lid; end if;
  select l.id into lid from public.motorist_custom_levels l
    where l.plays >= 3 and l.created_at < t0 order by md5(wk || l.id::text) limit 1;
  insert into public.motorist_weekly (week, level) values (wk, lid) on conflict (week) do nothing;
  select w.level into lid from public.motorist_weekly w where w.week = wk;
  return lid;
end $$;
revoke all on function private.motorist_weekly_level() from public, anon;
grant execute on function private.motorist_weekly_level() to authenticated;
create or replace function public.motorist_weekly_level()
returns uuid language sql security invoker set search_path = '' as $$
  select private.motorist_weekly_level();
$$;
revoke all on function public.motorist_weekly_level() from public, anon;
grant execute on function public.motorist_weekly_level() to authenticated;

-- Shrani ghost, če je rezultat manjši od mojega prejšnjega na tej progi.
-- Napake: not_authenticated, no_profile, unknown_level, impossible_time (pod 40 % zlatega časa; proga skupnosti: pod 25 % časa avtorja), ghost_too_big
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
  if p_level ~ '^custom:[0-9a-f-]{36}$' then
    select (l.dev_ms * 0.625)::int into gold from public.motorist_custom_levels l where l.id::text = substr(p_level, 8);
  else
    select t.gold_ms into gold from public.motorist_tracks t where t.level = p_level;
  end if;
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
  ('01-kamnolom', 32000),
  ('02-hlodi', 33000),
  ('03-gradbisce', 31300),
  ('04-zamrznjeno', 31800),
  ('05-tovarna', 42200),
  ('06-stara-skala', 41800),
  ('07-viharni-gozd', 37500),
  ('08-visoka-gradnja', 59600),
  ('09-ledeni-greben', 32900),
  ('10-neonska-noc', 47500),
  ('11-kamnite-stopnice', 48200),
  ('12-trhle-brvi', 54100),
  ('13-pod-zerjavi', 99200),
  ('14-smodnisnica', 50900),
  ('15-ledeni-slap', 52300),
  ('16-strehe-mesta', 55700),
  ('17-valjarna', 76200),
  ('18-severna-stena', 49000),
  ('19-pod-previsi', 51000),
  ('20-zadnja-gugalnica', 55500),
  ('21-razpotje', 24900),
  ('22-gozdni-razcep', 25300),
  ('23-tri-odri', 26600),
  ('24-zaledeni-rokav', 28400),
  ('25-neonsko-krizisce', 31700),
  ('26-livarna', 29200),
  ('27-kamnita-razpotja', 31700)
on conflict (level) do update set gold_ms = excluded.gold_ms;
-- END TRACKS
